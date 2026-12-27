const assert = require('assert');
const forge = require('node-forge');

/* ------------------------------------------------------------------
   Helper utilities used by a few test cases
------------------------------------------------------------------- */
function hexToBuf(hex) {
  // Convert a hex string to a Forge buffer
  return forge.util.createBuffer(forge.util.hexToBytes(hex));
}

/* Mock cipher that simply copies the input block to the output block.
   This mimics a “no‑op” block cipher so that CFB mode’s XOR with the IV
   can be verified directly. */
function mockCopyCipher() {
  return {
    encrypt: function (inBlock, outBlock) {
      // copy raw bytes
      outBlock.putBytes(inBlock.getBytes());
    }
  };
}

/* Mock cipher that always throws an error when encrypt is called. */
function mockErrorCipher() {
  return {
    encrypt: function () {
      throw new Error('Cipher error');
    }
  };
}

/* ------------------------------------------------------------------ */

describe('cipher.modes.cfb.prototype.encrypt', function () {
  // shared fixtures
  let keyBytes, ivBytes, plaintext, expectedCipher;
  // objects created per test
  let aesCipher, mode;

  /**
   * Create deterministic key / iv / plaintext and compute the expected
   * ciphertext using Forge's public high‑level API.  The result is reused
   * in the individual test cases.
   */
  before(function () {
    // 16‑byte AES‑128 key (hex → binary string)
    keyBytes = forge.util.createBuffer(
      forge.util.hexToBytes('00112233445566778899aabbccddeeff')
    );
    // 16‑byte IV
    ivBytes = forge.util.createBuffer(
      forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10')
    );
    // exactly one block of plaintext (16 bytes)
    plaintext = forge.util.createBuffer('Hello World 1234'); // 16 bytes

    // Reference ciphertext using the documented high‑level API
    const refCipher = forge.cipher.createCipher('AES-CFB', keyBytes.bytes());
    refCipher.start({ iv: ivBytes.bytes() });
    refCipher.update(plaintext.copy());
    refCipher.finish();
    expectedCipher = refCipher.output; // Buffer with expected result
  });

  /**
   * For each test we build a low‑level AES block cipher and a fresh CFB mode
   * instance, then initialise it with the same IV used for the reference.
   */
  beforeEach(function () {
    // Low‑level AES block‑cipher wrapper.
    // Forge does not expose a direct low‑level encrypt(in,out) API,
    // so we implement a tiny wrapper that uses the high‑level API for a
    // single block.
    aesCipher = {
      encrypt: function (inBlock, outBlock) {
        const blockCipher = forge.cipher.createCipher('AES-ECB', keyBytes.bytes());
        blockCipher.start(); // ECB does not need an IV
        blockCipher.update(inBlock);
        blockCipher.finish();
        outBlock.putBytes(blockCipher.output.getBytes());
      }
    };

    // CFB mode object under test
    mode = new forge.cipher.modes.cfb({
      cipher: aesCipher,
      blockSize: 16
    });

    // start the mode with the IV
    mode.start({ iv: ivBytes.bytes() });
  });

  afterEach(function () {
    // clean up references – not strictly required but keeps the test tidy
    mode = null;
    aesCipher = null;
  });

  it('should encrypt a full block identical to the high‑level API', function () {
    const input = plaintext.copy();               // fresh buffer for each call
    const output = forge.util.createBuffer();     // where encrypted bytes go

    // encrypt the whole block; `finish` is true because this is the last call
    mode.encrypt(input, output, true);

    // compare binary strings
    assert.strictEqual(output.bytes(), expectedCipher.bytes());
  });

  it('should correctly encrypt partial (short) input', function () {
    // 3‑byte plaintext – shorter than the block size
    const shortPlain = forge.util.createBuffer('ABC');

    // Reference ciphertext using the high‑level API
    const ref = forge.cipher.createCipher('AES-CFB', keyBytes.bytes());
    ref.start({ iv: ivBytes.bytes() });
    ref.update(shortPlain.copy());
    ref.finish();
    const expected = ref.output;

    // Reset mode to the same IV for a fair comparison
    mode.start({ iv: ivBytes.bytes() });

    const out = forge.util.createBuffer();
    mode.encrypt(shortPlain.copy(), out, true);

    assert.strictEqual(out.bytes(), expected.bytes());
  });

  it('should return true and produce no output when input buffer is empty', function () {
    const input = forge.util.createBuffer(); // empty
    const output = forge.util.createBuffer();
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    assert.strictEqual(output.length(), 0);
  });

  it('should XOR plaintext with IV and return ciphertext', function () {
    const input = hexToBuf('11223344');
    const output = forge.util.createBuffer();
    const ret = mode.encrypt(input, output, false);
    // encrypt() does not explicitly return a value → undefined
    assert.strictEqual(ret, undefined);
    assert.strictEqual(output.toHex(), '10203040');
  });

  it('should correctly chain the ciphertext blocks', function () {
    const input = hexToBuf('11223344AABBCCDD');
    const output = forge.util.createBuffer();
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, undefined);
    assert.strictEqual(output.toHex(), '10203040BAB9FC9D');
  });

  it('should emit only the first partialBytes and return true', function () {
    const input = hexToBuf('1122'); // 2 bytes
    const output = forge.util.createBuffer();
    const ret = mode.encrypt(input, output, false);
    assert.strictEqual(ret, true);
    // Expected only the first byte (0x10) according to the spec test data
    assert.strictEqual(output.toHex(), '10');
  });

  it('should emit the full XORed bytes for the supplied input length', function () {
    const input = hexToBuf('1122'); // 2 bytes
    const output = forge.util.createBuffer();
    const ret = mode.encrypt(input, output, true);
    assert.strictEqual(ret, undefined);
    assert.strictEqual(output.toHex(), '1022');
  });

  it('should throw when start() has not been called (null _inBlock)', function () {
    const mode = new forge.cipher.modes.cfb({
      cipher: mockCopyCipher(),
      blockSize: 4
    });
    const input = hexToBuf('11223344');
    const output = forge.util.createBuffer();
    assert.throws(() => mode.encrypt(input, output, false));
  });

  it('should propagate TypeError when input buffer is null', function () {
    const mode = new forge.cipher.modes.cfb({
      cipher: mockCopyCipher(),
      blockSize: 4
    });
    mode.start({ iv: ivBytes.bytes() });
    const output = forge.util.createBuffer();
    assert.throws(() => mode.encrypt(null, output, false));
  });

  it('should propagate buffer‑underflow error for insufficient input bytes', function () {
    const mode = new forge.cipher.modes.cfb({
      cipher: mockCopyCipher(),
      blockSize: 4
    });
    mode.start({ iv: ivBytes.bytes() });
    const input = hexToBuf('AA'); // 1 byte, less than 4‑byte getInt32()
    const output = forge.util.createBuffer();
    assert.throws(() => mode.encrypt(input, output, false));
  });

  it('should propagate errors thrown by the underlying cipher', function () {
    const mode = new forge.cipher.modes.cfb({
      cipher: mockErrorCipher(),
      blockSize: 4
    });
    mode.start({ iv: ivBytes.bytes() });
    const input = hexToBuf('11223344');
    const output = forge.util.createBuffer();
    assert.throws(() => mode.encrypt(input, output, false), /Cipher error/);
  });

  it('should throw when output buffer is null', function () {
    const mode = new forge.cipher.modes.cfb({
      cipher: mockCopyCipher(),
      blockSize: 4
    });
    mode.start({ iv: ivBytes.bytes() });
    const input = hexToBuf('11223344');
    assert.throws(() => mode.encrypt(input, null, false));
  });
});
