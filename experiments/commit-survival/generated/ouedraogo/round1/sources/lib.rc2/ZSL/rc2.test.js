/**
 * rc2.test.js
 *
 * Comprehensive tests for the RC2 implementation in node-forge.
 *
 * The tests cover:
 *   - Correctness of the encryption/decryption process (which internally
 *     uses the private `rol` and `ror` functions).
 *   - ECB mode with a known test vector from RFC 2268.
 *   - CBC mode with IV handling.
 *   - PKCS#7 padding during encryption and correct removal during decryption.
 *   - Detection of invalid padding on decryption.
 *
 * Run with: mocha rc2.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const rc2 = require('node-forge/lib/rc2'); // exports the forge.rc2 object

// Helper to convert a Buffer (or forge ByteBuffer) to a hex string
function toHex(buf) {
  // forge ByteBuffer has .bytes() method; Node Buffer has .toString('binary')
  const bytes = Buffer.isBuffer(buf) ? buf.toString('binary') : buf.getBytes();
  return forge.util.bytesToHex(bytes);
}

// Helper to create a forge ByteBuffer from an array of byte values
function bytesToBuffer(arr) {
  const buf = forge.util.createBuffer();
  arr.forEach(b => buf.putByte(b));
  return buf;
}

// Known test vector (RFC 2268, section 4)
// Key: 00 01 02 03 04 05 06 07
// Plaintext: 00 01 02 03 04 05 06 07
// Ciphertext (ECB, 128‑bit effective key): EB B7 73 F9 93 27 8E FF
const VECTOR_KEY = bytesToBuffer([0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07]);
const VECTOR_PLAIN = bytesToBuffer([0x00,0x01,0x02,0x03,0x04,0x05,0x06,0x07]);
const VECTOR_CIPHER_HEX = 'ebb773f993278eff';

describe('RC2 implementation (node-forge)', function () {
  describe('ECB mode encryption/decryption (known vector)', function () {
    it('should encrypt a single block to the RFC vector', function () {
      const cipher = rc2.startEncrypting(VECTOR_KEY, null);
      cipher.update(VECTOR_PLAIN);
      const ok = cipher.finish(); // PKCS#7 padding not needed (exact block size)
      assert.strictEqual(ok, true, 'finish should succeed');

      const encryptedHex = toHex(cipher.output);
      assert.strictEqual(encryptedHex, VECTOR_CIPHER_HEX,
        `Encrypted data should match RFC vector (${VECTOR_CIPHER_HEX})`);
    });

    it('should decrypt the RFC ciphertext back to the original plaintext', function () {
      const cipherTextBuf = bytesToBuffer([
        0xEB,0xB7,0x73,0xF9,0x93,0x27,0x8E,0xFF
      ]);

      const decipher = rc2.startDecrypting(VECTOR_KEY, null);
      decipher.update(cipherTextBuf);
      const ok = decipher.finish(); // should strip PKCS#7 padding (none present)
      assert.strictEqual(ok, true, 'finish should succeed');

      const decryptedHex = toHex(decipher.output);
      const expectedHex = toHex(VECTOR_PLAIN);
      assert.strictEqual(decryptedHex, expectedHex,
        'Decrypted data should equal original plaintext');
    });
  });

  describe('CBC mode with IV handling', function () {
    const iv = bytesToBuffer([0x01,0x02,0x03,0x04,0x05,0x06,0x07,0x08]);
    // Two‑block plaintext (16 bytes)
    const plainBytes = [
      0x10,0x11,0x12,0x13,0x14,0x15,0x16,0x17,
      0x20,0x21,0x22,0x23,0x24,0x25,0x26,0x27
    ];
    const plainBuf = bytesToBuffer(plainBytes);

    it('should encrypt and decrypt correctly using CBC mode', function () {
      // Encrypt
      const encryptor = rc2.startEncrypting(VECTOR_KEY, iv);
      encryptor.update(plainBuf);
      const encOk = encryptor.finish();
      assert.strictEqual(encOk, true, 'encryption finish should succeed');

      const cipherText = encryptor.output; // forge ByteBuffer

      // Decrypt (use the same IV)
      const decryptor = rc2.startDecrypting(VECTOR_KEY, iv);
      decryptor.update(cipherText);
      const decOk = decryptor.finish();
      assert.strictEqual(decOk, true, 'decryption finish should succeed');

      const decryptedHex = toHex(decryptor.output);
      const expectedHex = toHex(plainBuf);
      assert.strictEqual(decryptedHex, expectedHex,
        'CBC round‑trip should recover original plaintext');
    });
  });

  describe('PKCS#7 padding handling', function () {
    const key = VECTOR_KEY; // reuse the same 8‑byte key
    const iv = null; // ECB mode for simplicity

    it('should add PKCS#7 padding when plaintext length is not a multiple of 8', function () {
      // Plaintext: 5 bytes -> needs 3 bytes of padding (value 0x03)
      const shortPlain = bytesToBuffer([0xAA,0xBB,0xCC,0xDD,0xEE]);

      const encryptor = rc2.startEncrypting(key, iv);
      encryptor.update(shortPlain);
      const ok = encryptor.finish(); // padding applied automatically
      assert.strictEqual(ok, true, 'encryption finish should succeed');

      // The output length must be exactly one block (8 bytes)
      assert.strictEqual(encryptor.output.length(), 8,
        'output length after padding should be one block (8 bytes)');

      // Decrypt and verify original data is recovered (padding stripped)
      const decryptor = rc2.startDecrypting(key, iv);
      decryptor.update(encryptor.output);
      const decOk = decryptor.finish();
      assert.strictEqual(decOk, true, 'decryption finish should succeed');

      const decryptedHex = toHex(decryptor.output);
      const expectedHex = toHex(shortPlain);
      assert.strictEqual(decryptedHex, expectedHex,
        'Decrypted data should match original short plaintext');
    });

    it('should detect invalid padding and cause finish() to return false', function () {
      // Encrypt a normal block first
      const plain = bytesToBuffer([0x01,0x02,0x03,0x04,0x05,0x06,0x07,0x08]);
      const encryptor = rc2.startEncrypting(key, iv);
      encryptor.update(plain);
      const ok = encryptor.finish();
      assert.strictEqual(ok, true, 'encryption finish should succeed');

      // Tamper with the last byte to make padding invalid (e.g., set to 0xFF)
      const tampered = bytesToBuffer([]);
      tampered.putBytes(encryptor.output.getBytes()); // copy ciphertext
      // Overwrite last byte
      const lastPos = tampered.length() - 1;
      tampered.setByte(lastPos, 0xFF);

      const decryptor = rc2.startDecrypting(key, iv);
      decryptor.update(tampered);
      const decOk = decryptor.finish(); // should detect bad padding
      assert.strictEqual(decOk, false,
        'decryption finish should return false on invalid padding');
    });
  });
});
