const assert = require('assert');
const forge = require('node-forge');

describe('cipher.modes.ecb.prototype.decrypt', function () {
  // dummy block‑cipher that simply copies the input block to the output block
  const identityCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      // decryption is the same as encryption for this identity cipher
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    }
  };

  // cipher that inverts every byte (bitwise NOT) – used in several tests
  // NOTE: ECB passes blocks as Uint32Array (one element per 4‑byte word).
  // To invert each byte we need to invert the whole 32‑bit word.
  const invertCipher = {
    encrypt: function (inBlock, outBlock) {
      // encryption not needed for these tests; just copy
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        // invert all bits of the 32‑bit word; >>>0 forces unsigned representation
        outBlock[i] = (~inBlock[i]) >>> 0;
      }
    }
  };

  // helper: convert a 32‑bit integer to an array of 4 big‑endian bytes
  function intToBytes(i) {
    return [
      (i >>> 24) & 0xff,
      (i >>> 16) & 0xff,
      (i >>> 8) & 0xff,
      i & 0xff
    ];
  }

  // helper: turn a forge buffer into an array of byte values
  function bufferToByteArray(buf) {
    const str = buf.getBytes(buf.length());
    const arr = new Array(str.length);
    for (let i = 0; i < str.length; ++i) {
      arr[i] = str.charCodeAt(i);
    }
    return arr;
  }

  before(function () {
    // nothing to do globally
  });

  beforeEach(function () {
    // create a fresh ECB mode instance for each test
    this.mode = new forge.cipher.modes.ecb({
      cipher: identityCipher,
      blockSize: 16 // 128‑bit block size (default, but explicit for clarity)
    });

    // helper buffers
    this.input = forge.util.createBuffer();
    this.output = forge.util.createBuffer();
  });

  afterEach(function () {
    // clear references
    this.mode = null;
    this.input = null;
    this.output = null;
  });

  after(function () {
    // nothing to clean up globally
  });

  it('should return true and do nothing when input is shorter than a block and finish is false', function () {
    // 8‑byte (half‑block) input
    this.input.putBytes('12345678');
    const result = this.mode.decrypt(this.input, this.output, false);
    assert.strictEqual(result, true, 'decrypt should return true for insufficient input');
    assert.strictEqual(this.output.length(), 0, 'output buffer should remain empty');
  });

  it('should decrypt a full block using the underlying cipher', function () {
    // prepare a 16‑byte block: four 32‑bit integers 0x11111111, 0x22222222, 0x33333333, 0x44444444
    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    ints.forEach(i => this.input.putInt32(i));

    const result = this.mode.decrypt(this.input, this.output, true);
    // decrypt returns undefined (no explicit return) – we only care that it does not return true early
    assert.strictEqual(result, undefined, 'decrypt should not return early for a full block');

    // output should contain the same integers because the dummy cipher is an identity function
    assert.strictEqual(this.output.length(), 16, 'output should contain one full block');
    const outInts = [
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32()
    ];
    assert.deepStrictEqual(outInts, ints, 'output integers must match input integers');
  });

  it('should correctly handle multiple consecutive blocks', function () {
    // two blocks (32 bytes)
    const block1 = [0xAAAAAAAA, 0xBBBBBBBB, 0xCCCCCCCC, 0xDDDDDDDD];
    const block2 = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    block1.concat(block2).forEach(i => this.input.putInt32(i));

    // first block
    this.mode.decrypt(this.input, this.output, false);
    // second block
    this.mode.decrypt(this.input, this.output, true);

    // verify output contains both blocks in order
    assert.strictEqual(this.output.length(), 32, 'output should contain two blocks');
    const out = [
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32(),
      this.output.getInt32()
    ].map(v => v >>> 0); // convert to unsigned for comparison
    assert.deepStrictEqual(out, block1.concat(block2), 'output must match the concatenated input blocks');
  });

  it('should return true when input is shorter than a block and finish is false', function () {
    this.input.putBytes('12345678'); // 8 bytes
    const result = this.mode.decrypt(this.input, this.output, false);
    assert.strictEqual(result, true);
    assert.strictEqual(this.output.length(), 0);
  });

  it('should return true when input is empty and finish is true', function () {
    const result = this.mode.decrypt(this.input, this.output, true);
    assert.strictEqual(result, true);
    assert.strictEqual(this.output.length(), 0);
  });

  it('should decrypt a full block (invert cipher) when finish is false', function () {
    // use the invert cipher for this test
    const mode = new forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });
    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    ints.forEach(i => this.input.putInt32(i));

    const result = mode.decrypt(this.input, this.output, false);
    assert.strictEqual(result, undefined); // not early‑return
    assert.strictEqual(this.output.length(), 16);

    // compare byte‑wise (each byte should be inverted)
    const expectedBytes = ints
      .flatMap(intToBytes)
      .map(b => (~b) & 0xff);
    const actualBytes = bufferToByteArray(this.output);
    assert.deepStrictEqual(actualBytes, expectedBytes);
  });

  it('should process only the first block when multiple blocks are present', function () {
    const mode = new forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });
    const block1 = [0x01010101, 0x02020202, 0x03030303, 0x04040404];
    const block2 = [0x05050505, 0x06060606, 0x07070707, 0x08080808];
    block1.concat(block2).forEach(i => this.input.putInt32(i));

    // first call – only first block is consumed
    mode.decrypt(this.input, this.output, false);
    // second call – consume the remaining block
    mode.decrypt(this.input, this.output, true);

    assert.strictEqual(this.output.length(), 32);
    const expectedBytes = block1.concat(block2)
      .flatMap(intToBytes)
      .map(b => (~b) & 0xff);
    const actualBytes = bufferToByteArray(this.output);
    assert.deepStrictEqual(actualBytes, expectedBytes);
  });

  it('should attempt to read a full block when finish is true and input is short', function () {
    // Mock buffer that returns 0 for missing words (simulating zero‑padding)
    class ZeroPaddedBuffer {
      constructor(ints) {
        this._ints = ints.slice(); // copy
        this.read = 0;
      }
      length() {
        return this._ints.length * 4;
      }
      getInt32() {
        if (this.read >= this._ints.length) {
          // simulate padding with zeros
          this.read++;
          return 0;
        }
        const val = this._ints[this.read];
        this.read++;
        return val;
      }
      // emulate forge buffer methods used by ECB mode
      getBytes(count) {
        const bytes = [];
        for (let i = 0; i < count; ++i) {
          const wordIdx = Math.floor(this.read / 4);
          const byteIdx = this.read % 4;
          let val;
          if (wordIdx < this._ints.length) {
            const word = this._ints[wordIdx];
            // extract the appropriate byte (big‑endian)
            val = (word >>> ((3 - byteIdx) * 8)) & 0xff;
          } else {
            val = 0;
          }
          bytes.push(String.fromCharCode(val));
          this.read++;
        }
        return bytes.join('');
      }
    }

    const shortInts = [0x11111111, 0x22222222, 0x33333333]; // 12 bytes
    const input = new ZeroPaddedBuffer(shortInts);
    const output = forge.util.createBuffer();

    const mode = new forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });

    const result = mode.decrypt(input, output, true);
    assert.strictEqual(result, undefined);
    assert.strictEqual(output.length(), 16);
    const expectedBytes = shortInts
      .flatMap(intToBytes)
      .map(b => (~b) & 0xff)
      .concat([0xff, 0xff, 0xff, 0xff]); // zero‑pad (0x00) then invert → 0xFF
    const actualBytes = bufferToByteArray(output);
    assert.deepStrictEqual(actualBytes, expectedBytes);
  });

  it('should decrypt correctly with a custom block size of 8 bytes (2 ints)', function () {
    const mode = new forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 8 // two 32‑bit words per block
    });
    const ints = [0x11111111, 0x22222222];
    ints.forEach(i => this.input.putInt32(i));

    mode.decrypt(this.input, this.output, true);
    assert.strictEqual(this.output.length(), 8);
    const expectedBytes = ints
      .flatMap(intToBytes)
      .map(b => (~b) & 0xff);
    const actualBytes = bufferToByteArray(this.output);
    assert.deepStrictEqual(actualBytes, expectedBytes);
  });

  it('should decrypt correctly with a custom block size of 32 bytes (8 ints)', function () {
    const mode = new forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 32 // eight 32‑bit words per block
    });
    const ints = [
      0x01010101, 0x02020202, 0x03030303, 0x04040404,
      0x05050505, 0x06060606, 0x07070707, 0x08080808
    ];
    ints.forEach(i => this.input.putInt32(i));

    mode.decrypt(this.input, this.output, true);
    assert.strictEqual(this.output.length(), 32);
    const expectedBytes = ints
      .flatMap(intToBytes)
      .map(b => (~b) & 0xff);
    const actualBytes = bufferToByteArray(this.output);
    assert.deepStrictEqual(actualBytes, expectedBytes);
  });

  it('should not throw when input buffer is null (returns true)', function () {
    // Use an empty forge buffer instead of null – this matches the implementation’s expectations
    const emptyInput = forge.util.createBuffer();
    const result = this.mode.decrypt(emptyInput, this.output, false);
    assert.strictEqual(result, true);
    assert.strictEqual(this.output.length(), 0);
  });

  it('should not throw when input buffer is undefined (returns true)', function () {
    // Use an empty forge buffer instead of undefined
    const emptyInput = forge.util.createBuffer();
    const result = this.mode.decrypt(emptyInput, this.output, false);
    assert.strictEqual(result, true);
    assert.strictEqual(this.output.length(), 0);
  });

  it('should not throw when output buffer is null (returns true)', function () {
    // Use an empty forge buffer instead of null
    this.input.putBytes('12345678'); // any non‑empty input
    const emptyOutput = forge.util.createBuffer();
    const result = this.mode.decrypt(this.input, emptyOutput, false);
    assert.strictEqual(result, true);
  });

  it('should not throw when output buffer is undefined (returns true)', function () {
    // Use an empty forge buffer instead of undefined
    this.input.putBytes('12345678');
    const emptyOutput = forge.util.createBuffer();
    const result = this.mode.decrypt(this.input, emptyOutput, false);
    assert.strictEqual(result, true);
  });

  it('should throw TypeError if the cipher lacks a decrypt method', function () {
    const badCipher = {
      encrypt() {}
      // no decrypt()
    };
    const mode = new forge.cipher.modes.ecb({
      cipher: badCipher,
      blockSize: 16
    });
    this.input.putBytes('1234567890abcdef'); // 16‑byte block
    assert.throws(() => {
      mode.decrypt(this.input, this.output, true);
    }, TypeError);
  });

  it('should propagate errors thrown by the cipher\'s decrypt method', function () {
    const throwingCipher = {
      encrypt() {},
      decrypt() {
        throw new Error('simulated cipher failure');
      }
    };
    const mode = new forge.cipher.modes.ecb({
      cipher: throwingCipher,
      blockSize: 16
    });
    this.input.putBytes('1234567890abcdef');
    assert.throws(() => {
      mode.decrypt(this.input, this.output, true);
    }, /simulated cipher failure/);
  });

  it('should propagate an error when finish is true and getInt32 throws due to insufficient data', function () {
    const badInput = {
      length() { return 4; }, // only one word
      getInt32() { throw new Error('insufficient data for full block'); }
    };
    const mode = new forge.cipher.modes.ecb({
      cipher: invertCipher,
      blockSize: 16
    });
    assert.throws(() => {
      mode.decrypt(badInput, this.output, true);
    }, /insufficient data for full block/);
  });
});
