const assert = require('assert');
const forge = require('node-forge');
const aes = require('node-forge/lib/aes');

describe('node-forge AES module (lib/aes.js)', function () {
  /* ----------------------------------------------------------------------
   * Helper utilities for the tests
   * -------------------------------------------------------------------- */
  function hexToBytes(hex) {
    return forge.util.hexToBytes(hex);
  }

  // Convert a 16‑byte buffer (string) to an array of four big‑endian 32‑bit words
  function bytesToWords(bytes) {
    const words = [];
    for (let i = 0; i < 16; i += 4) {
      const w =
        (bytes.charCodeAt(i) << 24) |
        (bytes.charCodeAt(i + 1) << 16) |
        (bytes.charCodeAt(i + 2) << 8) |
        bytes.charCodeAt(i + 3);
      words.push(w >>> 0); // ensure unsigned
    }
    return words;
  }

  // Convert an array of four 32‑bit words to a 16‑byte string
  function wordsToBytes(words) {
    let out = '';
    for (const w of words) {
      out += String.fromCharCode((w >>> 24) & 0xff);
      out += String.fromCharCode((w >>> 16) & 0xff);
      out += String.fromCharCode((w >>> 8) & 0xff);
      out += String.fromCharCode(w & 0xff);
    }
    return out;
  }

  /* ----------------------------------------------------------------------
   * 1. _expandKey – basic sanity checks and key‑size handling
   * -------------------------------------------------------------------- */
  describe('_expandKey', function () {
    const vectors = [
      { // AES‑128
        keyHex: '000102030405060708090a0b0c0d0e0f',
        expectedWords: 44 // Nb * (Nr+1) = 4 * (10+1)
      },
      { // AES‑192
        keyHex: '000102030405060708090a0b0c0d0e0f1011121314151617',
        expectedWords: 52 // 4 * (12+1)
      },
      { // AES‑256
        keyHex: '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f',
        expectedWords: 60 // 4 * (14+1)
      }
    ];

    vectors.forEach(v => {
      it(`expands ${v.keyHex.length / 2 * 8}-bit key to ${v.expectedWords} words`, function () {
        const keyBytes = hexToBytes(v.keyHex);
        const schedule = aes._expandKey(keyBytes, false);
        assert.strictEqual(Array.isArray(schedule), true);
        assert.strictEqual(schedule.length, v.expectedWords);
      });
    });

    it('throws when the key length is invalid', function () {
      const badKey = hexToBytes('00112233'); // only 4 bytes
      assert.throws(() => aes._expandKey(badKey, false), /Invalid key parameter/);
    });

    it('produces a different schedule for decryption', function () {
      const key = hexToBytes('000102030405060708090a0b0c0d0e0f');
      const encSched = aes._expandKey(key, false);
      const decSched = aes._expandKey(key, true);
      // The schedules must have the same length but differ in content
      assert.strictEqual(encSched.length, decSched.length);
      // Simple check: first word is identical, last word differs
      assert.strictEqual(encSched[0], decSched[decSched.length - 4]);
      assert.notStrictEqual(encSched[1], decSched[decSched.length - 3]);
    });
  });

  /* ----------------------------------------------------------------------
   * 2. _updateBlock – low‑level block encryption / decryption
   * -------------------------------------------------------------------- */
  describe('_updateBlock', function () {
    const keyHex = '000102030405060708090a0b0c0d0e0f';
    const plainHex = '00112233445566778899aabbccddeeff';
    const cipherHex = '69c4e0d86a7b0430d8cdb78070b4c55a';

    const keyBytes = hexToBytes(keyHex);
    const plainBytes = hexToBytes(plainHex);
    const cipherBytes = hexToBytes(cipherHex);

    const plainWords = bytesToWords(plainBytes);
    const expectedCipherWords = bytesToWords(cipherBytes);

    let encSchedule, decSchedule;

    before(function () {
      encSchedule = aes._expandKey(keyBytes, false);
      decSchedule = aes._expandKey(keyBytes, true);
    });

    it('encrypts a single block correctly (AES‑128, ECB)', function () {
      const out = [0, 0, 0, 0];
      aes._updateBlock(encSchedule, plainWords, out, false);
      assert.deepStrictEqual(out, expectedCipherWords);
    });

    it('decrypts a single block correctly (AES‑128, ECB)', function () {
      const out = [0, 0, 0, 0];
      aes._updateBlock(decSchedule, expectedCipherWords, out, true);
      assert.deepStrictEqual(out, plainWords);
    });

    it('round‑trip using _updateBlock returns original plaintext', function () {
      const encrypted = [0, 0, 0, 0];
      aes._updateBlock(encSchedule, plainWords, encrypted, false);
      const decrypted = [0, 0, 0, 0];
      aes._updateBlock(decSchedule, encrypted, decrypted, true);
      assert.deepStrictEqual(decrypted, plainWords);
    });
  });

  /* ----------------------------------------------------------------------
   * 3. High‑level deprecated API – startEncrypting / startDecrypting
   * -------------------------------------------------------------------- */
  describe('deprecated cipher API (startEncrypting / startDecrypting)', function () {
    const keyHex = '000102030405060708090a0b0c0d0e0f';
    const ivHex = '101112131415161718191a1b1c1d1e1f';
    const plainHex = '00112233445566778899aabbccddeeff';
    const cipherHex = '69c4e0d86a7b0430d8cdb78070b4c55a';

    const key = hexToBytes(keyHex);
    const iv = hexToBytes(ivHex);
    const plain = hexToBytes(plainHex);
    const expectedCipher = hexToBytes(cipherHex);

    it('encrypts in ECB mode (no IV needed)', function () {
      const cipher = aes.startEncrypting(key, null, null, 'ECB');
      cipher.update(forge.util.createBuffer(plain));
      const finished = cipher.finish();
      assert.strictEqual(finished, true);
      const out = cipher.output.getBytes();
      assert.strictEqual(out, expectedCipher);
    });

    it('decrypts in ECB mode and recovers plaintext', function () {
      const decipher = aes.startDecrypting(key, null, null, 'ECB');
      decipher.update(forge.util.createBuffer(expectedCipher));
      const finished = decipher.finish();
      assert.strictEqual(finished, true);
      const out = decipher.output.getBytes();
      assert.strictEqual(out, plain);
    });

    it('encrypts and decrypts in CBC mode with a provided IV', function () {
      // Encrypt
      const enc = aes.startEncrypting(key, iv, null, 'CBC');
      enc.update(forge.util.createBuffer(plain));
      assert.strictEqual(enc.finish(), true);
      const ciphertext = enc.output.getBytes();

      // Decrypt
      const dec = aes.startDecrypting(key, iv, null, 'CBC');
      dec.update(forge.util.createBuffer(ciphertext));
      assert.strictEqual(dec.finish(), true);
      const recovered = dec.output.getBytes();

      assert.strictEqual(recovered, plain);
    });

    it('createEncryptionCipher returns a usable cipher object', function () {
      const cipher = aes.createEncryptionCipher(key, 'ECB');
      cipher.start(null);
      cipher.update(forge.util.createBuffer(plain));
      assert.strictEqual(cipher.finish(), true);
      const out = cipher.output.getBytes();
      assert.strictEqual(out, expectedCipher);
    });

    it('createDecryptionCipher returns a usable decipher object', function () {
      const decipher = aes.createDecryptionCipher(key, 'ECB');
      decipher.start(null);
      decipher.update(forge.util.createBuffer(expectedCipher));
      assert.strictEqual(decipher.finish(), true);
      const out = decipher.output.getBytes();
      assert.strictEqual(out, plain);
    });
  });

  /* ----------------------------------------------------------------------
   * 4. Algorithm class – low‑level encryption using the mode object
   * -------------------------------------------------------------------- */
  describe('Algorithm class', function () {
    const keyHex = '000102030405060708090a0b0c0d0e0f';
    const plainHex = '00112233445566778899aabbccddeeff';
    const cipherHex = '69c4e0d86a7b0430d8cdb78070b4c55a';

    const key = hexToBytes(keyHex);
    const plainWords = bytesToWords(hexToBytes(plainHex));
    const expectedCipherWords = bytesToWords(hexToBytes(cipherHex));

    it('initializes and encrypts a block via Algorithm.mode.cipher.encrypt', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      alg.initialize({ key, decrypt: false });

      const out = [0, 0, 0, 0];
      alg.mode.cipher.encrypt(plainWords, out);
      assert.deepStrictEqual(out, expectedCipherWords);
    });

    it('initializes for decryption and decrypts a block via Algorithm.mode.cipher.decrypt', function () {
      const alg = new aes.Algorithm('AES-ECB', forge.cipher.modes.ecb);
      alg.initialize({ key, decrypt: true });

      const out = [0, 0, 0, 0];
      alg.mode.cipher.decrypt(expectedCipherWords, out);
      assert.deepStrictEqual(out, plainWords);
    });
  });

  /* ----------------------------------------------------------------------
   * 5. Invalid usage – ensure proper errors are thrown
   * -------------------------------------------------------------------- */
  describe('error handling', function () {
    it('throws when startEncrypting receives a non‑string key', function () {
      assert.throws(() => aes.startEncrypting(12345, null, null, 'ECB'), /Invalid key parameter/);
    });

    it('throws when startDecrypting receives an unsupported mode', function () {
      const key = hexToBytes('000102030405060708090a0b0c0d0e0f');
      assert.throws(() => aes.startDecrypting(key, null, null, 'UNKNOWN'), /Unsupported mode/);
    });
  });
});
