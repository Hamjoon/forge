/**
 * Mocha tests for the AES implementation in node‑forge.
 *
 * The tests cover:
 *  - key schedule generation ( _expandKey )
 *  - single‑block encryption/decryption ( _updateBlock )
 *  - high‑level cipher creation ( startEncrypting / startDecrypting )
 *  - deprecated cipher factories ( createEncryptionCipher / createDecryptionCipher )
 *  - error handling for invalid keys
 *  - registration of the AES algorithms with forge.cipher
 *
 * The test vectors are taken from the NIST AES‑128 specification.
 *
 * Run with:
 *   npx mocha aes.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const aes = require('node-forge/lib/aes'); // the module under test

// -----------------------------------------------------------------------------
// Helper utilities
// -----------------------------------------------------------------------------
/**
 * Convert a hex string (without 0x prefix) to an array of 32‑bit words.
 * The string length must be a multiple of 8 (i.e. 4 bytes per word).
 */
function hexToWords(hex) {
  const words = [];
  for (let i = 0; i < hex.length; i += 8) {
    words.push(parseInt(hex.substr(i, 8), 16) >>> 0);
  }
  return words;
}

/**
 * Convert an array of 32‑bit words to a Buffer (big‑endian).
 */
function wordsToBuffer(words) {
  const buf = Buffer.alloc(words.length * 4);
  words.forEach((w, i) => buf.writeUInt32BE(w >>> 0, i * 4));
  return buf;
}

/**
 * Convert a Buffer (or forge ByteBuffer) to an array of 32‑bit words.
 */
function bufferToWords(buf) {
  if (buf instanceof forge.util.ByteBuffer) {
    buf = Buffer.from(buf.getBytes(), 'binary');
  }
  const words = [];
  for (let i = 0; i < buf.length; i += 4) {
    words.push(buf.readUInt32BE(i) >>> 0);
  }
  return words;
}

/**
 * Simple ECB encryption using the low‑level _updateBlock API.
 * Returns a Buffer of 16 bytes.
 */
function encryptBlockECB(keyWords, plainWords) {
  const schedule = aes._expandKey(keyWords, false);
  const out = new Array(4);
  aes._updateBlock(schedule, plainWords, out, false);
  return wordsToBuffer(out);
}

/**
 * Simple ECB decryption using the low‑level _updateBlock API.
 */
function decryptBlockECB(keyWords, cipherWords) {
  const schedule = aes._expandKey(keyWords, true);
  const out = new Array(4);
  aes._updateBlock(schedule, cipherWords, out, true);
  return wordsToBuffer(out);
}

// -----------------------------------------------------------------------------
// Test vectors from the AES‑128 specification (FIPS‑197)
// -----------------------------------------------------------------------------
const KEY_HEX = '2b7e151628aed2abf7158809cf4f3c'; // 128‑bit key
const PLAINTEXT_HEX = '3243f6a8885a308d313198a2e0370734';
const CIPHERTEXT_HEX = '3925841d02dc09fbdc118597196a0b32';

const KEY_WORDS = hexToWords(KEY_HEX);
const PLAINTEXT_WORDS = hexToWords(PLAINTEXT_HEX);
const CIPHERTEXT_WORDS = hexToWords(CIPHERTEXT_HEX);

// Expected first 8 words of the expanded key (AES‑128)
// Source: NIST FIPS‑197 Appendix A.1
const EXPECTED_EXPANDED_WORDS = [
  0x2b7e1516, 0x28aed2ab, 0xf7158809, 0xcf4f3c,
  0xa0fafe17, 0x88542cb1, 0x23a33939, 0x2a6c7605,
  // … the rest is not needed for the test, we will compare only these.
];

describe('node-forge AES implementation', function () {
  // -------------------------------------------------------------------------
  // _expandKey
  // -------------------------------------------------------------------------
  describe('_expandKey()', function () {
    it('should expand a valid 128‑bit key to 44 words (encryption)', function () {
      const schedule = aes._expandKey(KEY_WORDS, false);
      // AES‑128 => 4 (Nk) + 4* (Nr+1) = 44 words total
      assert.strictEqual(schedule.length, 44);
      // Verify the first 8 words match the published test vector
      for (let i = 0; i < EXPECTED_EXPANDED_WORDS.length; ++i) {
        assert.strictEqual(schedule[i] >>> 0, EXPECTED_EXPANDED_WORDS[i] >>> 0);
      }
    });

    it('should expand a valid 128‑bit key for decryption (schedule transformed)', function () {
      const encSchedule = aes._expandKey(KEY_WORDS, false);
      const decSchedule = aes._expandKey(KEY_WORDS, true);
      assert.strictEqual(decSchedule.length, encSchedule.length);
      // The first and last round keys are unchanged in the decryption schedule.
      // Verify that the first word stays the same.
      assert.strictEqual(decSchedule[0] >>> 0, encSchedule[0] >>> 0);
      // Verify that the last round key (words 40‑43) is also unchanged.
      const lastIdx = encSchedule.length - 4;
      for (let i = 0; i < 4; ++i) {
        assert.strictEqual(decSchedule[lastIdx + i] >>> 0, encSchedule[lastIdx + i] >>> 0);
      }
    });

    it('should throw on an invalid key length', function () {
      const badKey = [0x00112233, 0x44556677]; // only 2 words (64 bits)
      assert.throws(() => aes._expandKey(badKey, false), /Invalid key parameter/);
    });
  });

  // -------------------------------------------------------------------------
  // _updateBlock (ECB single‑block encryption / decryption)
  // -------------------------------------------------------------------------
  describe('_updateBlock()', function () {
    it('should encrypt a single 16‑byte block correctly (ECB)', function () {
      const outBuf = encryptBlockECB(KEY_WORDS, PLAINTEXT_WORDS);
      const expected = Buffer.from(CIPHERTEXT_HEX, 'hex');
      assert.deepStrictEqual(outBuf, expected);
    });

    it('should decrypt a single 16‑byte block correctly (ECB)', function () {
      const outBuf = decryptBlockECB(KEY_WORDS, CIPHERTEXT_WORDS);
      const expected = Buffer.from(PLAINTEXT_HEX, 'hex');
      assert.deepStrictEqual(outBuf, expected);
    });
  });

  // -------------------------------------------------------------------------
  // High‑level API: startEncrypting / startDecrypting (CBC mode)
  // -------------------------------------------------------------------------
  describe('high‑level startEncrypting / startDecrypting (CBC)', function () {
    const iv = forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw');
    const plaintext = 'The quick brown fox jumps over the lazy dog';
    const key = forge.util.createBuffer(KEY_HEX, 'raw');

    it('should encrypt and then decrypt to recover the original plaintext', function () {
      // Encrypt
      const encryptCipher = aes.startEncrypting(key, iv);
      encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
      encryptCipher.finish();
      const ciphertext = encryptCipher.output.getBytes();

      // Decrypt (reuse same IV)
      const decryptCipher = aes.startDecrypting(key, iv);
      decryptCipher.update(forge.util.createBuffer(ciphertext, 'raw'));
      decryptCipher.finish();

      const recovered = decryptCipher.output.getBytes();
      assert.strictEqual(recovered, plaintext);
    });
  });

  // -------------------------------------------------------------------------
  // Deprecated factories: createEncryptionCipher / createDecryptionCipher
  // -------------------------------------------------------------------------
  describe('deprecated cipher factories', function () {
    const key = forge.util.createBuffer(KEY_HEX, 'raw');
    const iv = forge.util.createBuffer('00112233445566778899aabbccddeeff', 'raw');
    const message = 'Hello, Forge!';

    it('createEncryptionCipher should produce a usable cipher', function () {
      const cipher = aes.createEncryptionCipher(key);
      cipher.start(iv);
      cipher.update(forge.util.createBuffer(message, 'utf8'));
      cipher.finish();
      const encrypted = cipher.output.getBytes();

      // Decrypt with the modern API to verify correctness
      const dec = forge.cipher.createDecipher('AES-CBC', key);
      dec.start({ iv: iv });
      dec.update(forge.util.createBuffer(encrypted, 'raw'));
      dec.finish();
      assert.strictEqual(dec.output.getBytes(), message);
    });

    it('createDecryptionCipher should produce a usable decipher', function () {
      // First encrypt with the modern API
      const enc = forge.cipher.createCipher('AES-CBC', key);
      enc.start({ iv: iv });
      enc.update(forge.util.createBuffer(message, 'utf8'));
      enc.finish();
      const encrypted = enc.output.getBytes();

      // Now decrypt with the deprecated factory
      const decipher = aes.createDecryptionCipher(key);
      decipher.start(iv);
      decipher.update(forge.util.createBuffer(encrypted, 'raw'));
      decipher.finish();
      assert.strictEqual(decipher.output.getBytes(), message);
    });
  });

  // -------------------------------------------------------------------------
  // Algorithm registration (AES‑ECB, AES‑CBC, …)
  // -------------------------------------------------------------------------
  describe('algorithm registration with forge.cipher', function () {
    it('should expose AES‑ECB through forge.cipher', function () {
      const key = forge.util.createBuffer(KEY_HEX, 'raw');
      const cipher = forge.cipher.createCipher('AES-ECB', key);
      cipher.start();
      cipher.update(forge.util.createBuffer(PLAINTEXT_HEX, 'raw'));
      cipher.finish();
      const out = cipher.output.getBytes();
      const expected = Buffer.from(CIPHERTEXT_HEX, 'hex').toString('binary');
      assert.strictEqual(out, expected);
    });

    it('should expose AES‑CBC through forge.cipher', function () {
      const key = forge.util.createBuffer(KEY_HEX, 'raw');
      const iv = forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'raw');
      const plaintext = forge.util.createBuffer(PLAINTEXT_HEX, 'raw');

      const cipher = forge.cipher.createCipher('AES-CBC', key);
      cipher.start({ iv: iv });
      cipher.update(plaintext);
      cipher.finish();
      const ciphertext = cipher.output.getBytes();

      // Decrypt with the same registered algorithm
      const decipher = forge.cipher.createDecipher('AES-CBC', key);
      decipher.start({ iv: iv });
      decipher.update(forge.util.createBuffer(ciphertext, 'raw'));
      decipher.finish();
      assert.strictEqual(decipher.output.getBytes(), plaintext.getBytes());
    });
  });

  // -------------------------------------------------------------------------
  // Edge cases
  // -------------------------------------------------------------------------
  describe('edge cases and error handling', function () {
    it('should reject startEncrypting with an invalid key', function () {
      const badKey = forge.util.createBuffer('short', 'raw'); // 5 bytes
      const iv = forge.util.createBuffer('000102030405060708090a0b0c0d0e0f', 'raw');
      assert.throws(() => aes.startEncrypting(badKey, iv), /Invalid key parameter/);
    });

    it('should reject startDecrypting with an invalid IV length', function () {
      const key = forge.util.createBuffer(KEY_HEX, 'raw');
      const shortIv = forge.util.createBuffer('0011', 'raw'); // 2 bytes
      assert.throws(() => aes.startDecrypting(key, shortIv), /Invalid IV/);
    });
  });
});
