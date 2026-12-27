const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Simple mock buffer that mimics the subset of the forge API used in the tests.
 *
 * @param {Object} opts
 * @param {number} [opts.length] - Total byte length of the buffer (may be less than data length to simulate short buffers).
 * @param {Array<number>} [opts.data] - Array of 32‑bit integers that will be returned by getInt32().
 * @param {Function} [opts.getInt32] - Custom getInt32 implementation (overrides default).
 * @param {Function} [opts.putInt32] - Custom putInt32 implementation (overrides default).
 * @returns {Object} mock buffer
 */
function createMockBuffer(opts = {}) {
  const totalBytes = typeof opts.length === 'number'
    ? opts.length
    : (Array.isArray(opts.data) ? opts.data.length * 4 : 0);

  const buf = {
    // read pointer (in bytes) – matches forge's `read` property
    read: 0,
    // internal storage for default getInt32 implementation
    _data: Array.isArray(opts.data) ? opts.data.slice() : [],
    // total byte size of the buffer
    _total: totalBytes,

    // Returns the number of remaining bytes (total - read)
    length() {
      return this._total - this.read;
    },

    // Default getInt32 reads sequentially from `_data`
    getInt32: opts.getInt32
      ? opts.getInt32
      : function () {
          const idx = this.read / 4;
          if (idx >= this._data.length) {
            throw new Error('Buffer underflow');
          }
          const val = this._data[idx];
          this.read += 4;
          return val;
        },

    // Default putInt32 simply advances the read pointer (the tests never inspect written data)
    putInt32: opts.putInt32
      ? opts.putInt32
      : function () {
          this.read += 4;
        }
  };

  return buf;
}

/**
 * Deterministic "invert" cipher used in several tests.
 * It writes the bitwise NOT of each 32‑bit word to the output block.
 */
const invertCipher = {
  encrypt(inBlock, outBlock) {
    for (let i = 0; i < inBlock.length; ++i) {
      outBlock[i] = (~inBlock[i]) >>> 0;
    }
  },
  decrypt() {
    /* not needed for these tests */
  }
};

/**
 * Helper that reads `count` 32‑bit integers from a forge buffer and returns them as
 * **unsigned** 32‑bit numbers. Forge's `getInt32` returns signed values, which makes
 * direct comparison with unsigned expectations fail for values ≥ 0x80000000.
 *
 * @param {Object} buf Forge buffer
 * @param {number} count Number of 32‑bit words to read
 * @returns {Array<number>} Unsigned integers
 */
function readUnsignedInts(buf, count) {
  const arr = [];
  for (let i = 0; i < count; ++i) {
    arr.push(buf.getInt32() >>> 0);
  }
  return arr;
}

describe('cipher.modes.ecb.prototype.encrypt', function () {
  let fakeCipher;
  let ecbMode;
  let input;
  let output;

  // Runs once before all tests
  before(function () {
    // simple deterministic cipher: each 32‑bit word is incremented by 1
    fakeCipher = {
      encrypt: function (inBlock, outBlock) {
        for (let i = 0; i < inBlock.length; ++i) {
          outBlock[i] = (inBlock[i] + 1) >>> 0; // keep as unsigned 32‑bit
        }
      },
      decrypt: function () {} // not used in these tests
    };
  });

  // Runs before each test – creates a fresh ECB mode instance and buffers
  beforeEach(function () {
    // create a new ECB mode object with our fake cipher
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: fakeCipher,
      blockSize: 16 // default, but explicit for clarity
    });

    // fresh buffers for every test
    input = node_forge.util.createBuffer();
    output = node_forge.util.createBuffer();
  });

  // Runs after each test – nothing special to clean up for now
  afterEach(function () {
    // clear references (helps GC in long test suites)
    ecbMode = null;
    input = null;
    output = null;
  });

  // Runs once after all tests
  after(function () {
    // no global teardown required
  });

  it('should return true and produce no output when input is smaller than blockSize', function () {
    // put only two 32‑bit words (8 bytes) – less than the 16‑byte block
    input.putInt32(0x11111111);
    input.putInt32(0x22222222);

    const result = ecbMode.encrypt(input, output, false);

    // encrypt returns true to indicate “need more data”
    assert.strictEqual(result, true);
    // output buffer must stay empty
    assert.strictEqual(output.length(), 0);
    // input buffer should be unchanged (read pointer not advanced)
    assert.strictEqual(input.read, 0);
  });

  it('should encrypt a full block and write the transformed data to output', function () {
    // four 32‑bit words = 16 bytes (exact block size)
    const plaintext = [0x01020304, 0x05060708, 0x090A0B0C, 0x0D0E0F10];
    plaintext.forEach(w => input.putInt32(w));

    const result = ecbMode.encrypt(input, output, false);

    // encrypt returns undefined (no explicit return) – we only care that it didn’t return true
    assert.notStrictEqual(result, true);
    // output should now contain 4 words
    assert.strictEqual(output.length(), 16);

    // verify each word was incremented by 1 (our fake cipher logic)
    const expected = plaintext.map(w => (w + 1) >>> 0);
    const actual = readUnsignedInts(output, 4);
    assert.deepStrictEqual(actual, expected);
  });

  it('should encrypt a full block even when input length < blockSize but finish is true', function () {
    // mock input reports length 8 (two 32‑bit words) but getInt32 returns four words
    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    input = createMockBuffer({
      length: 8,
      data: ints
    });

    // use the invert cipher for deterministic expected output
    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });

    const result = ecbMode.encrypt(input, output, true);
    assert.notStrictEqual(result, true); // should not return true

    // read back the four encrypted ints as unsigned values
    const actual = readUnsignedInts(output, 4);
    const expected = ints.map(v => (~v) >>> 0);
    assert.deepStrictEqual(actual, expected);
  });

  it('should encrypt a full block when input length equals blockSize', function () {
    const ints = [0xAAAAAAAA, 0xBBBBBBBB, 0xCCCCCCCC, 0xDDDDDDDD];
    ints.forEach(w => input.putInt32(w));

    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });

    const result = ecbMode.encrypt(input, output, false);
    assert.notStrictEqual(result, true);

    const actual = readUnsignedInts(output, 4);
    const expected = ints.map(v => (~v) >>> 0);
    assert.deepStrictEqual(actual, expected);
  });

  it('should encrypt multiple blocks when input contains more than one block', function () {
    const ints = [
      0x01010101, 0x02020202, 0x03030303, 0x04040404,
      0x05050505, 0x06060606, 0x07070707, 0x08080808
    ];
    ints.forEach(w => input.putInt32(w));

    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });

    // Call encrypt repeatedly until the input buffer is empty.
    while (input.length() > 0) {
      const finish = input.length() <= 16; // true for the last block
      ecbMode.encrypt(input, output, finish);
    }

    const actual = readUnsignedInts(output, ints.length);
    const expected = ints.map(v => (~v) >>> 0);
    assert.deepStrictEqual(actual, expected);
  });

  it('should respect a custom blockSize of 8 bytes (2 ints)', function () {
    const ints = [0x11223344, 0xAABBCCDD];
    ints.forEach(w => input.putInt32(w));

    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 8
    });

    const result = ecbMode.encrypt(input, output, false);
    assert.notStrictEqual(result, true);

    const actual = readUnsignedInts(output, 2);
    const expected = ints.map(v => (~v) >>> 0);
    assert.deepStrictEqual(actual, expected);
  });

  it('should encrypt only the first block when finish is false and extra data remains', function () {
    const ints = [
      0x11111111, 0x22222222, 0x33333333, 0x44444444, // first block
      0x55555555 // leftover (4 bytes, total 20 bytes)
    ];
    ints.forEach(w => input.putInt32(w));

    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });

    const result = ecbMode.encrypt(input, output, false);
    assert.notStrictEqual(result, true);

    // Verify only first four ints were written
    const written = readUnsignedInts(output, 4);
    const expected = ints.slice(0, 4).map(v => (~v) >>> 0);
    assert.deepStrictEqual(written, expected);

    // The input buffer should still contain the fifth int (read pointer advanced 16 bytes)
    assert.strictEqual(input.read, 16);
  });

  it('should throw when the ECB mode is constructed without a cipher', function () {
    const ecbNoCipher = new node_forge.cipher.modes.ecb({ blockSize: 16 });
    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    ints.forEach(w => input.putInt32(w));

    assert.throws(() => {
      ecbNoCipher.encrypt(input, output, false);
    }, TypeError);
  });

  it('should throw when input buffer is null', function () {
    assert.throws(() => {
      ecbMode.encrypt(null, output, false);
    }, TypeError);
  });

  it('should propagate errors thrown by input.getInt32 when finish is true', function () {
    input = createMockBuffer({
      length: 8,
      getInt32: function () {
        throw new Error('Buffer underflow');
      }
    });

    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });

    assert.throws(() => {
      ecbMode.encrypt(input, output, true);
    }, /Buffer underflow/);
  });

  it('should let exceptions thrown by the cipher propagate', function () {
    const badCipher = {
      encrypt: function () {
        throw new Error('Simulated hardware failure');
      },
      decrypt: function () {}
    };
    const ecbBad = new node_forge.cipher.modes.ecb({
      cipher: badCipher,
      blockSize: 16
    });

    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    ints.forEach(w => input.putInt32(w));

    assert.throws(() => {
      ecbBad.encrypt(input, output, false);
    }, /Simulated hardware failure/);
  });

  it('should throw when the supplied cipher lacks an encrypt function', function () {
    const incompleteCipher = {}; // no encrypt
    const ecbBad = new node_forge.cipher.modes.ecb({
      cipher: incompleteCipher,
      blockSize: 16
    });

    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    ints.forEach(w => input.putInt32(w));

    assert.throws(() => {
      ecbBad.encrypt(input, output, false);
    }, TypeError);
  });

  it('should throw when output buffer is null', function () {
    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    ints.forEach(w => input.putInt32(w));

    assert.throws(() => {
      ecbMode.encrypt(input, null, false);
    }, TypeError);
  });

  it('should propagate errors thrown by output.putInt32', function () {
    const badOutput = createMockBuffer({
      putInt32: function () {
        throw new Error('Write error');
      }
    });

    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    ints.forEach(w => input.putInt32(w));

    ecbMode = new node_forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });

    assert.throws(() => {
      ecbMode.encrypt(input, badOutput, false);
    }, /Write error/);
  });
});
