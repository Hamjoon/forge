/**
 * aes.test.js
 *
 * Comprehensive Mocha test suite for the `node-forge/lib/aes` module.
 *
 * The tests cover:
 *   • Exported API functions and their basic functionality.
 *   • Edge‑cases and error handling (invalid keys, missing IVs, etc.).
 *   • Internal helpers (`_expandKey`, `_updateBlock`) via the public API.
 *   • Indirect verification of internal registration (`registerAlgorithm`).
 *
 * Run with:
 *   mocha aes.test.js
 *
 * Note: The test file uses only Node's built‑in `assert` module and the
 * `node-forge` package (which provides the `forge` namespace).
 */

const assert = require('assert');
const forge = require('node-forge');
const aes = require('node-forge/lib/aes');

describe('node-forge/lib/aes (exported API)', function () {
  // -------------------------------------------------------------------------
  // Helper utilities
  // -------------------------------------------------------------------------
  /**
   * Convert a hex string to a Forge ByteBuffer.
   */
  function hexToBuffer(hex) {
    return forge.util.createBuffer(forge.util.hexToBytes(hex));
  }

  /**
   * Simple wrapper that encrypts a single block with a given cipher.
   * Returns the ciphertext as a hex string.
   */
  function encryptBlock(cipher, plaintextHex) {
    const pt = hexToBuffer(plaintextHex);
    cipher.start({ iv: '' }); // ECB modes ignore IV; CBC requires a real IV
    cipher.update(pt);
    cipher.finish();
    return forge.util.bytesToHex(cipher.output.getBytes());
  }

  /**
   * Simple wrapper that decrypts a single block with a given decipher.
   * Returns the plaintext as a hex string.
   */
  function decryptBlock(decipher, ciphertextHex) {
    const ct = hexToBuffer(ciphertextHex);
    decipher.start({ iv: '' });
    decipher.update(ct);
    decipher.finish();
    return forge.util.bytesToHex(decipher.output.getBytes());
  }

  // -------------------------------------------------------------------------
  // 1. startEncrypting / startDecrypting (basic flow)
  // -------------------------------------------------------------------------
  describe('startEncrypting / startDecrypting', function () {
    const key = '00112233445566778899aabbccddeeff'; // 16‑byte hex string
    const iv = '0102030405060708090a0b0c0d0e0f10'; // 16‑byte hex string
    const plaintext = '00112233445566778899aabbccddeeff';
    const expectedCiphertext =
      '69c4e0d86a7b0430d8cdb78070b4c55a'; // AES‑128‑ECB test vector

    it('should encrypt and decrypt a single block (CBC mode)', function () {
      // encrypt
      const enc = aes.startEncrypting(
        forge.util.hexToBytes(key),
        forge.util.hexToBytes(iv),
        null,
        'CBC'
      );
      enc.start(forge.util.hexToBytes(iv));
      enc.update(hexToBuffer(plaintext));
      enc.finish();
      const ctHex = forge.util.bytesToHex(enc.output.getBytes());

      // decrypt
      const dec = aes.startDecrypting(
        forge.util.hexToBytes(key),
        forge.util.hexToBytes(iv),
        null,
        'CBC'
      );
      dec.start(forge.util.hexToBytes(iv));
      dec.update(hexToBuffer(ctHex));
      dec.finish();
      const ptHex = forge.util.bytesToHex(dec.output.getBytes());

      assert.strictEqual(ptHex, plaintext);
    });

    it('should work with the default mode (CBC) when mode omitted', function () {
      const enc = aes.startEncrypting(
        forge.util.hexToBytes(key),
        forge.util.hexToBytes(iv)
      ); // mode defaults to CBC
      enc.start(forge.util.hexToBytes(iv));
      enc.update(hexToBuffer(plaintext));
      enc.finish();
      const ctHex = forge.util.bytesToHex(enc.output.getBytes());

      const dec = aes.startDecrypting(
        forge.util.hexToBytes(key),
        forge.util.hexToBytes(iv)
      );
      dec.start(forge.util.hexToBytes(iv));
      dec.update(hexToBuffer(ctHex));
      dec.finish();
      const ptHex = forge.util.bytesToHex(dec.output.getBytes());

      assert.strictEqual(ptHex, plaintext);
    });
  });

  // -------------------------------------------------------------------------
  // 2. createEncryptionCipher / createDecryptionCipher (deferred start)
  // -------------------------------------------------------------------------
  describe('createEncryptionCipher / createDecryptionCipher', function () {
    const key = forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f');
    const iv = forge.util.hexToBytes('101112131415161718191a1b1c1d1e1f');
    const plaintext = '00112233445566778899aabbccddeeff';

    it('should return a cipher that can be started later (CBC)', function () {
      const cipher = aes.createEncryptionCipher(key, 'CBC');
      cipher.start({ iv: iv });
      cipher.update(hexToBuffer(plaintext));
      cipher.finish();
      const ctHex = forge.util.bytesToHex(cipher.output.getBytes());

      const decipher = aes.createDecryptionCipher(key, 'CBC');
      decipher.start({ iv: iv });
      decipher.update(hexToBuffer(ctHex));
      decipher.finish();
      const ptHex = forge.util.bytesToHex(decipher.output.getBytes());

      assert.strictEqual(ptHex, plaintext);
    });
  });

  // -------------------------------------------------------------------------
  // 3. Algorithm constructor and initialize()
  // -------------------------------------------------------------------------
  describe('Algorithm constructor & initialize()', function () {
    const key16 = forge.util.createBuffer(forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f'));
    const key24 = forge.util.createBuffer(forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f1011121314151617'));
    const key32 = forge.util.createBuffer(forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'));

    it('should initialise correctly with a 128‑bit key (array of bytes)', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      assert.doesNotThrow(() => alg.initialize({ key: key16, decrypt: false }));
    });

    it('should initialise correctly with a 192‑bit key (array of bytes)', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      assert.doesNotThrow(() => alg.initialize({ key: key24, decrypt: false }));
    });

    it('should initialise correctly with a 256‑bit key (array of bytes)', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      assert.doesNotThrow(() => alg.initialize({ key: key32, decrypt: false }));
    });

    it('should throw on an invalid key length', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      const badKey = forge.util.createBuffer('short');
      assert.throws(() => alg.initialize({ key: badKey, decrypt: false }), /Invalid key parameter/);
    });

    it('should initialise for decryption when decrypt flag is true', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      assert.doesNotThrow(() => alg.initialize({ key: key16, decrypt: true }));
    });
  });

  // -------------------------------------------------------------------------
  // 4. _expandKey (internal helper, accessed via exported property)
  // -------------------------------------------------------------------------
  describe('_expandKey', function () {
    const key128 = [0x00010203, 0x04050607, 0x08090a0b, 0x0c0d0e0f]; // 4 words

    it('should expand a 128‑bit key to 44 words (AES‑128)', function () {
      const expanded = aes._expandKey(key128, false);
      // 4 * (10 + 1) = 44 words
      assert.strictEqual(expanded.length, 44);
      // The first four words must equal the original key
      assert.deepStrictEqual(expanded.slice(0, 4), key128);
    });

    it('should produce a different schedule when decrypt flag is true', function () {
      const enc = aes._expandKey(key128, false);
      const dec = aes._expandKey(key128, true);
      // The schedules are not identical (because of inverse‑mix transformation)
      assert.notDeepStrictEqual(enc, dec);
    });

    it('should throw when supplied with an invalid key array', function () {
      assert.throws(() => aes._expandKey([0x00, 0x01], false), /Invalid key parameter/);
    });
  });

  // -------------------------------------------------------------------------
  // 5. _updateBlock – verify against known test vector (AES‑128‑ECB)
  // -------------------------------------------------------------------------
  describe('_updateBlock', function () {
    const keyHex = '000102030405060708090a0b0c0d0e0f';
    const plaintextHex = '00112233445566778899aabbccddeeff';
    const expectedCipherHex = '69c4e0d86a7b0430d8cdb78070b4c55a';

    // Helper to obtain the expanded key schedule for encryption
    function getExpandedKey() {
      const keyBytes = forge.util.createBuffer(forge.util.hexToBytes(keyHex));
      // Convert buffer to array of 32‑bit words (same way as Algorithm does)
      const w = [];
      for (let i = 0; i < 4; ++i) {
        w.push(keyBytes.getInt32());
      }
      return aes._expandKey(w, false);
    }

    it('should encrypt a single block to the NIST test vector', function () {
      const expanded = getExpandedKey();
      const input = [
        parseInt(plaintextHex.substr(0, 8), 16),
        parseInt(plaintextHex.substr(8, 8), 16),
        parseInt(plaintextHex.substr(16, 8), 16),
        parseInt(plaintextHex.substr(24, 8), 16)
      ];
      const output = new Array(4);
      aes._updateBlock(expanded, input, output, false);
      const resultHex = output
        .map(w => ('00000000' + (w >>> 0).toString(16)).slice(-8))
        .join('');
      assert.strictEqual(resultHex, expectedCipherHex);
    });

    it('should decrypt the ciphertext back to the original plaintext', function () {
      const expanded = getExpandedKey();
      // First encrypt to get schedule for decryption (inverse)
      const encSchedule = aes._expandKey(expanded.slice(0, 4), true);
      const input = [
        parseInt(expectedCipherHex.substr(0, 8), 16),
        parseInt(expectedCipherHex.substr(8, 8), 16),
        parseInt(expectedCipherHex.substr(16, 8), 16),
        parseInt(expectedCipherHex.substr(24, 8), 16)
      ];
      const output = new Array(4);
      aes._updateBlock(encSchedule, input, output, true);
      const resultHex = output
        .map(w => ('00000000' + (w >>> 0).toString(16)).slice(-8))
        .join('');
      assert.strictEqual(resultHex, plaintextHex);
    });
  });

  // -------------------------------------------------------------------------
  // 6. Indirect test of registerAlgorithm (algorithm registration)
  // -------------------------------------------------------------------------
  describe('Algorithm registration (registerAlgorithm)', function () {
    it('should allow creation of a cipher for each registered AES mode', function () {
      const modes = ['ECB', 'CBC', 'CFB', 'OFB', 'CTR', 'GCM'];
      const key = forge.util.createBuffer(forge.util.hexToBytes('000102030405060708090a0b0c0d0e0f'));
      modes.forEach(mode => {
        const algoName = `AES-${mode}`;
        const cipher = forge.cipher.createCipher(algoName, key);
        assert.ok(cipher, `Cipher for ${algoName} should be created`);
      });
    });
  });

  // -------------------------------------------------------------------------
  // 7. Edge‑case & error handling for public helpers
  // -------------------------------------------------------------------------
  describe('Edge cases & error handling', function () {
    const key = forge.util.hexToBytes('00112233445566778899aabbccddeeff');

    it('startEncrypting should throw if IV is missing for CBC mode', function () {
      const cipher = aes.startEncrypting(key, null, null, 'CBC');
      // The underlying forge cipher will throw when start is called without an IV
      assert.throws(() => cipher.start(null), /Invalid IV/);
    });

    it('createEncryptionCipher should accept undefined mode (defaults to CBC)', function () {
      const cipher = aes.createEncryptionCipher(key);
      assert.strictEqual(cipher.algorithm, 'AES-CBC');
    });

    it('Algorithm.initialize should reject non‑array key after conversion', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      const badKey = 'short'; // not 16/24/32 bytes
      assert.throws(() => alg.initialize({ key: badKey, decrypt: false }), /Invalid key parameter/);
    });
  });
});
