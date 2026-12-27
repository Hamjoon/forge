const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Simple mock input that mimics a forge buffer enough for the ECB mode
 * implementation. It tracks the remaining byte length and returns 32‑bit
 * integers via getInt32().
 */
class MockInput {
  /**
   * @param {number} totalBytes – total number of bytes the buffer pretends to have.
   * @param {number[]} [ints] – optional array of 32‑bit integers to return on getInt32().
   */
  constructor(totalBytes, ints = []) {
    this._total = totalBytes;          // original size in bytes
    this._ints = ints.slice();        // copy of supplied ints
    this._pos = 0;                    // number of ints already read
    this._bytesRead = 0;              // bytes consumed so far
  }
  /** Remaining bytes (like forge buffers). */
  length() {
    return this._total - this._bytesRead;
  }
  /** Return the next 32‑bit word (zero‑pad if none supplied). */
  getInt32() {
    let val = 0;
    if (this._pos < this._ints.length) {
      val = this._ints[this._pos];
    }
    this._pos++;
    this._bytesRead += 4;
    // ensure unsigned 32‑bit
    return val >>> 0;
  }
}

/**
 * Simple mock output that records each 32‑bit word written via putInt32().
 */
class MockOutput {
  constructor() {
    this.written = []; // array of unsigned 32‑bit ints
  }
  /** Record a 32‑bit word. */
  putInt32(v) {
    this.written.push(v >>> 0);
  }
  /** Length in bytes of the data written so far. */
  length() {
    return this.written.length * 4;
  }
}

/**
 * Factory for a fake block cipher.
 * By default it performs bitwise NOT on each word; a custom transform can be
 * supplied (e.g., v => (v + 1) >>> 0).
 *
 * @param {function(number): number} [transform] – optional per‑word transformation.
 * @returns {{encrypt:function(Array,Array),decrypt:function(Array,Array)}}
 */
function createFakeCipher(transform) {
  const fn = typeof transform === 'function'
    ? transform
    : (v) => (~v) >>> 0; // default NOT

  return {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = fn(inBlock[i]);
      }
    },
    decrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = fn(inBlock[i]);
      }
    }
  };
}

/**
 * Helper to create a forge buffer filled with sequential bytes 0x00‑0x0F.
 */
function createSequentialBuffer() {
  const buf = node_forge.util.createBuffer();
  for (let i = 0; i < 16; ++i) {
    buf.putByte(i);
  }
  return buf;
}

describe('cipher.modes.ecb.prototype.encrypt', function () {
  let mode;          // the ECB mode instance
  let fakeCipher;    // a minimal block‑cipher mock
  let input;         // forge buffer or mock input that supplies plaintext
  let output;        // forge buffer or mock output that receives ciphertext

  beforeEach(function () {
    // fresh fake cipher and ECB mode before each test.
    fakeCipher = createFakeCipher();
    mode = new node_forge.cipher.modes.ecb({
      cipher: fakeCipher,
      blockSize: 16 // 128‑bit block size (default, explicit for clarity)
    });
    input = node_forge.util.createBuffer();
    output = node_forge.util.createBuffer();
  });

  afterEach(function () {
    mode = null;
    fakeCipher = null;
    input = null;
    output = null;
  });

  it('should return true and produce no output when input is smaller than blockSize and finish is false', function () {
    // 8‑byte input (half a block)
    for (let i = 0; i < 8; ++i) {
      input.putByte(i);
    }

    const result = mode.encrypt(input, output, false);
    assert.strictEqual(result, true, 'encrypt should return true for insufficient data');
    assert.strictEqual(output.length(), 0, 'output buffer should remain empty');
  });

  it('should encrypt a full block and write the transformed data to output', function () {
    // Fill input with a full 16‑byte block (0x00 … 0x0F)
    input = createSequentialBuffer();

    // Perform encryption (finish flag irrelevant for a full block)
    const result = mode.encrypt(input, output, false);
    // encrypt returns undefined when a block is processed; we only care that it does not return true
    assert.notStrictEqual(result, true, 'encrypt should process the block, not return early true');

    // Verify output length matches blockSize
    assert.strictEqual(output.length(), 16, 'output should contain exactly one block (16 bytes)');

    // Verify each 32‑bit word is the bitwise NOT of the corresponding input word
    input = createSequentialBuffer(); // reset to original values for reading
    for (let i = 0; i < 4; ++i) { // 4 ints per block
      const inInt = input.getInt32();          // signed 32‑bit
      const outInt = output.getInt32();        // signed 32‑bit
      const expected = (~inInt) >>> 0;         // unsigned NOT
      const outUnsigned = outInt >>> 0;         // convert signed to unsigned for comparison
      assert.strictEqual(outUnsigned, expected,
        `ciphertext word ${i} should be bitwise NOT of plaintext word`);
    }
  });

  it('should encrypt when finish is true even if input length is less than blockSize but > 0', function () {
    // 12‑byte input (still less than blockSize)
    for (let i = 0; i < 12; ++i) {
      input.putByte(i);
    }

    // According to the implementation, when finish===true and there is some data,
    // the block is still processed (the early‑return condition is negated).
    const result = mode.encrypt(input, output, true);
    assert.notStrictEqual(result, true, 'encrypt should process data when finish is true');

    // The mock cipher will still be called once, consuming the first 16‑byte block.
    // Since our input buffer only has 12 bytes, the getInt32 calls will read whatever
    // bytes remain (forge buffers pad with zeros when reading past the end), which is
    // acceptable for this unit test – we only assert that some output was produced.
    assert.strictEqual(output.length(), 16, 'output should contain a full block after finish=true');
  });

  it('ECB encrypt – insufficient input, finish false (early return)', function () {
    // 8‑byte input, getInt32 must never be called.
    input = new MockInput(8);
    output = new MockOutput();

    const result = mode.encrypt(input, output, false);
    assert.strictEqual(result, true, 'should return true for insufficient data');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('ECB encrypt – insufficient input, finish true but empty input (early return)', function () {
    input = new MockInput(0);
    output = new MockOutput();

    const result = mode.encrypt(input, output, true);
    assert.strictEqual(result, true, 'should return true when no data even if finish=true');
    assert.strictEqual(output.length(), 0, 'output must stay empty');
  });

  it('ECB encrypt – insufficient input, finish true with data (branch falls through)', function () {
    // 8‑byte input but finish=true forces processing.
    // Provide four 32‑bit ints (the method will read four regardless of length).
    const ints = [0x11223344, 0x55667788, 0x99AABBCC, 0xDDEEFF00];
    input = new MockInput(8, ints);
    output = new MockOutput();

    const result = mode.encrypt(input, output, true);
    assert.notStrictEqual(result, true, 'should process data when finish=true and length>0');

    // Expected output = bitwise NOT of each int (XOR with 0xFFFFFFFF)
    const expected = ints.map(v => (~v) >>> 0);
    assert.deepStrictEqual(output.written, expected, 'output ints must be NOT‑ed');
  });

  it('ECB encrypt – sufficient input (exact blockSize)', function () {
    // Use a cipher that adds 1 to each word.
    fakeCipher = createFakeCipher(v => (v + 1) >>> 0);
    mode = new node_forge.cipher.modes.ecb({
      cipher: fakeCipher,
      blockSize: 16
    });

    const ints = [0x00000001, 0x00000002, 0x00000003, 0x00000004];
    input = new MockInput(16, ints);
    output = new MockOutput();

    const result = mode.encrypt(input, output, false);
    assert.notStrictEqual(result, true, 'should encrypt the block');

    const expected = ints.map(v => (v + 1) >>> 0);
    assert.deepStrictEqual(output.written, expected, 'each word should be incremented by 1');
  });

  it('ECB encrypt – exact blockSize with finish true', function () {
    // Cipher that adds 1 (same as previous test).
    fakeCipher = createFakeCipher(v => (v + 1) >>> 0);
    mode = new node_forge.cipher.modes.ecb({
      cipher: fakeCipher,
      blockSize: 16
    });

    const ints = [0x11111111, 0x22222222, 0x33333333, 0x44444444];
    input = new MockInput(16, ints);
    output = new MockOutput();

    const result = mode.encrypt(input, output, true);
    assert.notStrictEqual(result, true, 'should encrypt even when finish=true');

    const expected = ints.map(v => (v + 1) >>> 0);
    assert.deepStrictEqual(output.written, expected);
  });

  it('ECB encrypt – multiple blocks (single call processes only first block)', function () {
    // Cipher that adds 1.
    fakeCipher = createFakeCipher(v => (v + 1) >>> 0);
    mode = new node_forge.cipher.modes.ecb({
      cipher: fakeCipher,
      blockSize: 16
    });

    const ints = [
      0x01010101, 0x02020202, 0x03030303, 0x04040404,
      0x05050505, 0x06060606, 0x07070707, 0x08080808
    ];
    input = new MockInput(32, ints);
    output = new MockOutput();

    const result = mode.encrypt(input, output, false);
    assert.notStrictEqual(result, true, 'first block should be processed');

    // Only first four ints are encrypted.
    const expected = ints.slice(0, 4).map(v => (v + 1) >>> 0);
    assert.deepStrictEqual(output.written, expected, 'output must contain only first block');
  });

  it('ECB encrypt – custom blockSize (8 bytes, i.e., 2 ints)', function () {
    // Cipher that adds 1.
    fakeCipher = createFakeCipher(v => (v + 1) >>> 0);
    // instantiate with blockSize 8 (2 ints per block)
    mode = new node_forge.cipher.modes.ecb({
      cipher: fakeCipher,
      blockSize: 8
    });

    const ints = [0xAAAAAAAA, 0x55555555];
    input = new MockInput(8, ints);
    output = new MockOutput();

    const result = mode.encrypt(input, output, false);
    assert.notStrictEqual(result, true, 'should encrypt the custom‑size block');

    const expected = ints.map(v => (v + 1) >>> 0);
    assert.deepStrictEqual(output.written, expected);
  });

  it('ECB encrypt – missing cipher should throw when encrypt is invoked', function () {
    // Create mode without a cipher.
    mode = new node_forge.cipher.modes.ecb({
      blockSize: 16
    });

    const ints = [0, 0, 0, 0];
    input = new MockInput(16, ints);
    output = new MockOutput();

    assert.throws(() => {
      mode.encrypt(input, output, false);
    }, /undefined|TypeError/, 'encrypt should throw because this.cipher is undefined');
  });

  it('ECB encrypt – input longer than blockSize with finish true (process first block only)', function () {
    // Cipher that adds 1.
    fakeCipher = createFakeCipher(v => (v + 1) >>> 0);
    mode = new node_forge.cipher.modes.ecb({
      cipher: fakeCipher,
      blockSize: 16
    });

    const ints = [
      0x0A0A0A0A, 0x0B0B0B0B, 0x0C0C0C0C, 0x0D0D0D0D,
      0x0E0E0E0E, 0x0F0F0F0F, 0x10101010, 0x11111111
    ];
    input = new MockInput(24, ints);
    output = new MockOutput();

    const result = mode.encrypt(input, output, true);
    assert.notStrictEqual(result, true, 'first block should be processed even with finish=true');

    const expected = ints.slice(0, 4).map(v => (v + 1) >>> 0);
    assert.deepStrictEqual(output.written, expected);
  });

  it('ECB encrypt – real forge buffers with NOT‑cipher (full block)', function () {
    // Re‑use the NOT‑cipher from beforeEach.
    // Populate a real forge buffer with sequential bytes 0x00‑0x0F.
    const realInput = node_forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) {
      realInput.putByte(i);
    }
    const realOutput = node_forge.util.createBuffer();

    // encrypt; method returns undefined on success.
    const ret = mode.encrypt(realInput, realOutput, false);
    assert.notStrictEqual(ret, true, 'should process the block');

    // Verify each 32‑bit word is bitwise NOT of the original.
    const expected = [];
    const src = node_forge.util.createBuffer();
    for (let i = 0; i < 16; ++i) src.putByte(i);
    for (let i = 0; i < 4; ++i) {
      const inWord = src.getInt32();
      expected.push((~inWord) >>> 0);
    }

    // read output words
    const outWords = [];
    for (let i = 0; i < 4; ++i) {
      outWords.push(realOutput.getInt32() >>> 0);
    }
    assert.deepStrictEqual(outWords, expected);
  });
});
