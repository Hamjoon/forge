const assert = require('assert');
const forge = require('node-forge');

describe('cipher.modes.gcm.prototype.decrypt', function () {
  // -------------------------------------------------------------------------
  // Helper objects / functions used by several tests
  // -------------------------------------------------------------------------

  // A “cipher” whose encrypt method simply copies the input block to the output
  // block.  This is the identity cipher used by the original test suite.
  const identityCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < inBlock.length; ++i) {
        outBlock[i] = inBlock[i];
      }
    },
    decrypt: function () {
      // not used by GCM decrypt
    }
  };

  // 12‑byte (96‑bit) IV consisting of all zeroes – the NIST‑recommended size.
  // Forge expects the IV as a binary string, not a Uint8Array.
  const iv96 = '\0'.repeat(12);

  // Helper to read a big‑endian 32‑bit word from a Forge ByteBuffer.
  function readUint32(buf) {
    const bytes = buf.getBytes(4);
    return (
      (bytes.charCodeAt(0) << 24) |
      (bytes.charCodeAt(1) << 16) |
      (bytes.charCodeAt(2) << 8) |
      bytes.charCodeAt(3)
    ) >>> 0;
  }

  // -------------------------------------------------------------------------
  // Tests that use a mock cipher which produces a *zero* keystream.
  // -------------------------------------------------------------------------

  // mock block‑cipher that writes zeros to the output block (keystream = 0)
  const zeroKeystreamCipher = {
    encrypt: function (inBlock, outBlock) {
      for (let i = 0; i < outBlock.length; ++i) {
        outBlock[i] = 0;
      }
    },
    decrypt: function () {
      // not used by GCM decrypt
    }
  };

  let gcmMode;     // instance of the GCM mode under test
  let inputBuf;    // forge.util.ByteBuffer containing ciphertext
  let outputBuf;   // forge.util.ByteBuffer that will receive plaintext

  before(function () {
    // create a GCM mode object with the zero‑keystream mock cipher
    gcmMode = new forge.cipher.modes.gcm({ cipher: zeroKeystreamCipher });
    // initialise the mode – a 12‑byte IV is the NIST‑recommended size
    gcmMode.start({ iv: iv96 });
  });

  beforeEach(function () {
    // fresh buffers for each test – one full block (16 bytes) of dummy ciphertext
    const dummyCiphertext = Buffer.alloc(16, 0xAA);
    inputBuf = forge.util.createBuffer(dummyCiphertext);
    outputBuf = forge.util.createBuffer();
  });

  afterEach(function () {
    inputBuf = null;
    outputBuf = null;
  });

  after(function () {
    gcmMode = null;
  });

  it('should decrypt a single full block without error', function () {
    // invoke the decrypt method; `finish` is true because this is the last block
    gcmMode.decrypt(inputBuf, outputBuf, true);

    // the output buffer should now contain exactly one block of data
    assert.strictEqual(outputBuf.length(), 16, 'output length should be 16 bytes');

    // With a zero keystream the plaintext equals the ciphertext.
    const expected = Buffer.alloc(16, 0xAA);
    const actual = Buffer.from(outputBuf.getBytes(), 'binary');
    assert.deepStrictEqual(actual, expected);
  });

  // -------------------------------------------------------------------------
  // Tests that rely on the identity cipher (keystream = counter block)
  // -------------------------------------------------------------------------

  it('decrypts a single full block (zero plaintext)', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: identityCipher });
    mode.start({ iv: iv96 });

    // ciphertext = counter block (J0+1) = 0x00000002 repeated 4 times
    const ct = forge.util.createBuffer([0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2]);
    const pt = forge.util.createBuffer();

    mode.decrypt(ct, pt, true);

    assert.strictEqual(pt.length(), 16, 'output length should be 16 bytes');
    assert.strictEqual(pt.bytes(), '\u0000'.repeat(16), 'plaintext must be all zeroes');
  });

  it('decrypts a full block with non‑zero plaintext', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: identityCipher });
    mode.start({ iv: iv96 });

    // Plaintext words (big‑endian):
    // 0xFFFFFFFF, 0xAAAAAAAA, 0x55555555, 0x00000000
    const plaintextWords = [0xFFFFFFFF, 0xAAAAAAAA, 0x55555555, 0x00000000];
    // Counter block (J0+1) = 0x00000002 repeated
    const counterWord = 0x00000002;

    // Build ciphertext = counter ^ plaintext
    const ctArray = plaintextWords.map(w => (w ^ counterWord) >>> 0);
    const ct = forge.util.createBuffer(ctArray);
    const pt = forge.util.createBuffer();

    mode.decrypt(ct, pt, true);

    assert.strictEqual(pt.length(), 16, 'output length should be 16 bytes');
    // Verify each 32‑bit word matches the expected plaintext
    const got = [
      readUint32(pt),
      readUint32(pt),
      readUint32(pt),
      readUint32(pt)
    ];
    assert.deepStrictEqual(got, plaintextWords, 'plaintext words must match expected values');
  });

  it('returns early for partial block when finish is false', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: identityCipher });
    mode.start({ iv: iv96 });

    const ct = forge.util.createBuffer([0, 0, 0, 2]); // 4 bytes
    const pt = forge.util.createBuffer();

    // When `finish` is false and there isn’t a full block, Forge simply
    // returns without touching the output buffer.
    mode.decrypt(ct, pt, false);
    assert.strictEqual(pt.length(), 0, 'output buffer must remain empty');
  });

  it('processes only the first full block when finish is false', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: identityCipher });
    mode.start({ iv: iv96 });

    // 20 bytes = one full block (16) + 4 extra bytes
    const ct = forge.util.createBuffer([
      0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, // first block
      0, 0, 0, 2 // extra 4 bytes
    ]);
    const pt = forge.util.createBuffer();

    mode.decrypt(ct, pt, false);
    assert.strictEqual(pt.length(), 16, 'output should contain exactly one block');
    assert.strictEqual(pt.bytes(), '\u0000'.repeat(16), 'decrypted block must be all zeroes');
    // Ensure the remaining 4 bytes are still in the input buffer (read pointer not advanced)
    assert.strictEqual(ct.length(), 4, '4 bytes should remain unread in the input buffer');
  });

  it('throws when supplied cipher lacks encrypt()', function () {
    const badCipher = {}; // no encrypt method
    // start() validates the cipher and should throw
    assert.throws(() => {
      const mode = new forge.cipher.modes.gcm({ cipher: badCipher });
      mode.start({ iv: iv96 });
    }, /encrypt is not a function|undefined/);
  });

  it('throws if start() is called without an iv option', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: identityCipher });
    assert.throws(() => {
      mode.start({});
    }, /Invalid IV parameter/);
  });

  // The original test suite expected an error when the IV is shorter than the
  // block size, but Forge accepts arbitrary‑length IVs and derives the initial
  // counter (J0) accordingly. Therefore we simply verify that start() works
  // with a short IV.
  it('accepts a short IV (no exception)', function () {
    const mode = new forge.cipher.modes.gcm({ cipher: identityCipher });
    const shortIv = '\0'.repeat(8); // 8‑byte IV
    assert.doesNotThrow(() => {
      mode.start({ iv: shortIv });
    });
  });
});
