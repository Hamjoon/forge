/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

/* -------------------------------------------------------------------------- */
/* Helper objects used by the tests                                           */
/* -------------------------------------------------------------------------- */

/**
 * Simple identity cipher – returns the block unchanged.
 * Used for most unit‑style tests where we want to verify CBC bookkeeping.
 */
const identityCipher = {
  encrypt(block) {
    // block is a binary string; return it unchanged
    return block;
  },
  decrypt(block) {
    return block;
  }
};

/**
 * Zero IV string (8 bytes for the tests that use blockSize = 8).
 */
const zeroIv = '\x00'.repeat(8);

/**
 * Mock buffer that mimics forge.util.ByteBuffer for the operations used in
 * the CBC mode implementation. It records every 32‑bit word written via
 * putInt32() so the tests can inspect the output.
 */
class MockBuffer {
  constructor(words) {
    this._buf = forge.util.createBuffer();
    this._written = [];

    if (Array.isArray(words)) {
      for (const w of words) {
        this._buf.putInt32(w);
      }
    }
  }

  /** Read a 32‑bit integer (consumes 4 bytes). */
  getInt32() {
    return this._buf.getInt32();
  }

  /** Write a 32‑bit integer (adds 4 bytes). */
  putInt32(v) {
    this._buf.putInt32(v);
    this._written.push(v);
  }

  /** Number of remaining bytes in the buffer. */
  length() {
    return this._buf.length();
  }

  /** Return the raw bytes of the buffer (used for creating new buffers). */
  bytes() {
    return this._buf.bytes();
  }

  /** Return the array of 32‑bit words that have been written. */
  getWritten() {
    return this._written;
  }
}

/**
 * Buffer that throws when getInt32() is called – used to test error
 * propagation from the input buffer.
 */
class ThrowingBuffer {
  getInt32() {
    throw new Error('read error');
  }
  length() {
    return 4; // arbitrary non‑zero length
  }
}

/**
 * Helper that creates a minimal AES‑ECB “cipher” object exposing encrypt()
 * and decrypt() methods that operate on a single block (16‑byte string).
 * This wrapper is required because the CBC mode implementation expects a
 * cipher with these two methods.
 */
function makeEcbCipher(key) {
  return {
    encrypt(block) {
      const enc = forge.cipher.createCipher('AES-ECB', key);
      enc.start();
      enc.update(forge.util.createBuffer(block));
      enc.finish();
      return enc.output.getBytes();
    },
    decrypt(block) {
      const dec = forge.cipher.createDecipher('AES-ECB', key);
      dec.start();
      dec.update(forge.util.createBuffer(block));
      dec.finish();
      return dec.output.getBytes();
    }
  };
}

/**
 * Convert an array of 32‑bit words to a binary string (big‑endian).
 * Used for passing IVs that the library expects as a string.
 */
function ivWordsToString(words) {
  const buf = forge.util.createBuffer();
  for (const w of words) {
    buf.putInt32(w);
  }
  return buf.getBytes();
}

/* -------------------------------------------------------------------------- */
/* Test suite                                                                  */
/* -------------------------------------------------------------------------- */

describe('cipher.modes.cbc.prototype.encrypt', function () {
  // shared variables
  let keyBuffer;
  let ivBuffer;
  let plainBuffer;
  let blockCipher; // low‑level ECB cipher used by CBC mode

  before(function () {
    // create a 16‑byte zero key and IV
    const zero16 = '\x00'.repeat(16);
    keyBuffer = forge.util.createBuffer(zero16);
    ivBuffer = forge.util.createBuffer(zero16);

    // example plaintext (two blocks to also test multi‑block handling)
    const plaintext = '\x01\x02\x03\x04\x05\x06\x07\x08' +
                      '\x09\x0a\x0b\x0c\x0d\x0e\x0f\x10' + // block 1
                      '\x11\x12\x13\x14\x15\x16\x17\x18' +
                      '\x19\x1a\x1b\x1c\x1d\x1e\x1f\x20'; // block 2
    plainBuffer = forge.util.createBuffer(plaintext);

    // low‑level ECB cipher (stateless block encrypt/decrypt)
    blockCipher = makeEcbCipher(keyBuffer.bytes());
  });

  it('should encrypt and then decrypt to recover the original plaintext', function () {
    // ---- Encryption -------------------------------------------------------
    const encryptMode = new forge.cipher.modes.cbc({
      cipher: blockCipher,
      blockSize: 16
    });
    encryptMode.start({ iv: ivBuffer.bytes() });

    const inputEnc = forge.util.createBuffer(plainBuffer.bytes());
    const outputEnc = forge.util.createBuffer();

    // encrypt block‑by‑block (CBC encrypt processes a single block per call)
    while (inputEnc.length() > 0) {
      const finish = inputEnc.length() <= 16; // true on the last block
      encryptMode.encrypt(inputEnc, outputEnc, finish);
    }

    // ---- Decryption -------------------------------------------------------
    const decryptMode = new forge.cipher.modes.cbc({
      cipher: blockCipher,
      blockSize: 16
    });
    decryptMode.start({ iv: ivBuffer.bytes() });

    const inputDec = forge.util.createBuffer(outputEnc.bytes());
    const outputDec = forge.util.createBuffer();

    while (inputDec.length() > 0) {
      const finish = inputDec.length() <= 16;
      decryptMode.decrypt(inputDec, outputDec, finish);
    }

    // ---- Assertion ---------------------------------------------------------
    assert.strictEqual(
      outputDec.bytes(),
      plainBuffer.bytes(),
      'Decrypted output should match the original plaintext'
    );
  });

  it('should return true immediately when input buffer is empty (early‑exit)', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    // No start() – early‑exit does not need IV
    const input = new MockBuffer(); // length 0
    const output = new MockBuffer();
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true, 'encrypt should return true');
    assert.deepStrictEqual(output.getWritten(), [], 'output must stay empty');
    assert.strictEqual(mode._prev, undefined, '_prev must stay undefined');
  });

  it('should return true for short input when finish is false (early‑exit)', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    const input = new MockBuffer([0xAAAAAAAA]); // 4 bytes (< blockSize)
    const output = new MockBuffer();
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.deepStrictEqual(output.getWritten(), []);
    assert.strictEqual(mode._prev, undefined);
  });

  it('should encrypt a partial block when finish is true', function () {
    // Prepare mode with a known previous block
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    mode._prev = [0x11111111, 0x22222222]; // simulate prior IV/ciphertext

    // Input: one 32‑bit word (4 bytes) – less than blockSize, finish = true
    const input = new MockBuffer([0xAAAAAAAA]); // 0xAAAAAAAA
    const output = new MockBuffer();

    const ret = mode.encrypt(input, output, true);
    // encrypt does not return anything (undefined) when it proceeds
    assert.strictEqual(ret, undefined);

    // Expected XOR: 0xAAAAAAAA ^ 0x11111111 = 0xBBBBBBBB
    // Identity cipher copies the XORed value to output
    assert.deepStrictEqual(output.getWritten(), [0xBBBBBBBB]);

    // _prev should be updated to the ciphertext block (same as output)
    assert.deepStrictEqual(mode._prev, [0xBBBBBBBB]);
  });

  it('should encrypt a full block with zero IV (identity cipher)', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    // start with zero IV (8‑byte zero string)
    mode.start({ iv: zeroIv });

    const input = new MockBuffer([0x01020304, 0x05060708]);
    const output = new MockBuffer();

    mode.encrypt(input, output, false);

    // XOR with zero IV yields the same plaintext
    assert.deepStrictEqual(output.getWritten(), [0x01020304, 0x05060708]);

    // _prev should now contain the ciphertext (identical to plaintext)
    assert.deepStrictEqual(mode._prev, [0x01020304, 0x05060708]);
  });

  it('should encrypt using a custom IV array (identity cipher)', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    // IV supplied as integer array – convert to string for start()
    const ivArray = [0xAAAAAAAA, 0xBBBBBBBB];
    mode.start({ iv: ivWordsToString(ivArray) });

    const input = new MockBuffer([0x11111111, 0x22222222]);
    const output = new MockBuffer();

    mode.encrypt(input, output, false);

    // Expected XOR:
    // 0x11111111 ^ 0xAAAAAAAA = 0xBBBBBBBB
    // 0x22222222 ^ 0xBBBBBBBB = 0x99999999
    assert.deepStrictEqual(output.getWritten(), [0xBBBBBBBB, 0x99999999]);
    assert.deepStrictEqual(mode._prev, [0xBBBBBBBB, 0x99999999]);
  });

  it('should reuse previous ciphertext when start is called with iv:null', function () {
    // First encryption with explicit IV
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    const firstIv = [0xAAAAAAAA, 0xBBBBBBBB];
    mode.start({ iv: ivWordsToString(firstIv) });

    const input1 = new MockBuffer([0x11111111, 0x22222222]);
    const output1 = new MockBuffer();
    mode.encrypt(input1, output1, false);
    assert.deepStrictEqual(output1.getWritten(), [0x11111111, 0x22222222]);
    assert.deepStrictEqual(mode._prev, [0x11111111, 0x22222222]);

    // Second encryption – reuse previous ciphertext via iv:null
    mode.start({ iv: null });
    const input2 = new MockBuffer([0x33333333, 0x44444444]);
    const output2 = new MockBuffer();
    mode.encrypt(input2, output2, false);

    // Expected XOR:
    // 0x33333333 ^ 0x11111111 = 0x22222222
    // 0x44444444 ^ 0x22222222 = 0x66666666
    assert.deepStrictEqual(output2.getWritten(), [0x22222222, 0x66666666]);
    assert.deepStrictEqual(mode._prev, [0x22222222, 0x66666666]);
  });

  it('should process only one block when input contains multiple blocks (partial)', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    mode.start({ iv: ivWordsToString([0x00000000, 0x00000000]) });

    // 12 bytes = 3 words; blockSize = 8 bytes = 2 words
    const input = new MockBuffer([0x11111111, 0x22222222, 0x33333333]);
    const output = new MockBuffer();

    mode.encrypt(input, output, false);

    // Only first two words are processed
    assert.deepStrictEqual(output.getWritten(), [0x11111111, 0x22222222]);
    // One word (4 bytes) should remain unread
    assert.strictEqual(input.length(), 4);
    // _prev updated to first ciphertext block
    assert.deepStrictEqual(mode._prev, [0x11111111, 0x22222222]);
  });

  it('should encrypt correctly when finish flag is true and input size equals blockSize', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    mode.start({ iv: ivWordsToString([0x01010101, 0x02020202]) });

    const input = new MockBuffer([0x11111111, 0x22222222]);
    const output = new MockBuffer();

    mode.encrypt(input, output, true);

    // XOR with IV:
    // 0x11111111 ^ 0x01010101 = 0x10101010
    // 0x22222222 ^ 0x02020202 = 0x20202020
    assert.deepStrictEqual(output.getWritten(), [0x10101010, 0x20202020]);
    assert.deepStrictEqual(mode._prev, [0x10101010, 0x20202020]);
  });

  it('should throw an Error when start is called without an IV', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    assert.throws(() => mode.start({}), /Invalid IV parameter/);
  });

  it('should throw TypeError when encrypt is called before start (no _prev)', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    const input = new MockBuffer([0x11111111, 0x22222222]);
    const output = new MockBuffer();
    assert.throws(() => mode.encrypt(input, output, false), TypeError);
  });

  it('should throw TypeError when cipher implementation is missing', function () {
    const mode = new forge.cipher.modes.cbc({
      // no cipher supplied
      blockSize: 8
    });
    // start provides a valid IV so that early‑exit is bypassed
    mode.start({ iv: ivWordsToString([0x01020304, 0x05060708]) });

    const input = new MockBuffer([0x11111111, 0x22222222]);
    const output = new MockBuffer();

    assert.throws(() => mode.encrypt(input, output, false), TypeError);
  });

  it('should throw TypeError when input buffer is null', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    mode.start({ iv: zeroIv });
    const output = new MockBuffer();

    assert.throws(() => mode.encrypt(null, output, false), TypeError);
  });

  it('should throw TypeError when output buffer is null', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    mode.start({ iv: zeroIv });
    const input = new MockBuffer([0x11111111, 0x22222222]);

    assert.throws(() => mode.encrypt(input, null, false), TypeError);
  });

  it('should propagate errors thrown by input.getInt32()', function () {
    const mode = new forge.cipher.modes.cbc({
      cipher: identityCipher,
      blockSize: 8
    });
    mode.start({ iv: zeroIv });

    const input = new ThrowingBuffer();
    const output = new MockBuffer();

    assert.throws(() => mode.encrypt(input, output, false), /read error/);
  });
});
