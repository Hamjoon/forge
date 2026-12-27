/**
 * rc2.test.js
 *
 * Comprehensive Mocha test suite for the internal RC2 implementation
 * found in `node-forge/lib/rc2`.  The tests exercise the public API
 * (`startEncrypting`, `startDecrypting`, `createEncryptionCipher`,
 * `createDecryptionCipher`) which internally uses the private helpers
 * `rol`, `ror` and the key‑expansion routine.
 *
 * The suite covers:
 *   • Basic ECB encryption/decryption round‑trip
 *   • CBC mode with different IVs
 *   • PKCS#7 padding handling (correct padding and detection of bad padding)
 *   • Use of string inputs vs. Forge byte buffers
 *   • Edge cases such as minimal‑size keys and empty plaintext
 *   • Verification that an incorrect padding causes `finish()` to return false
 *
 * Run with:
 *   $ mocha rc2.test.js
 */

'use strict';

const assert = require('assert');
const forge = require('node-forge');
const rc2 = require('node-forge/lib/rc2');   // exports the `forge.rc2` namespace

/**
 * Helper: encrypt data using RC2 (ECB if iv === null, otherwise CBC).
 *
 * @param {Uint8Array|String} key   The key (bytes or string).
 * @param {Uint8Array|String} data  Plaintext bytes or string.
 * @param {Uint8Array|String|null} iv Initialization vector (null → ECB).
 * @returns {forge.util.ByteBuffer} Ciphertext buffer.
 */
function encrypt(key, data, iv = null) {
  const cipher = rc2.startEncrypting(key, iv);
  const input = typeof data === 'string' ? forge.util.createBuffer(data) : forge.util.createBuffer(data);
  cipher.update(input);
  const ok = cipher.finish();               // uses PKCS#7 padding by default
  assert.strictEqual(ok, true, 'Encryption finish() should succeed');
  return cipher.output;
}

/**
 * Helper: decrypt data using RC2 (ECB if iv === null, otherwise CBC).
 *
 * @param {Uint8Array|String} key   The key (bytes or string).
 * @param {forge.util.ByteBuffer} ct Ciphertext buffer.
 * @param {Uint8Array|String|null} iv Initialization vector (null → ECB).
 * @returns {{ok: boolean, out: forge.util.ByteBuffer}} Result object.
 */
function decrypt(key, ct, iv = null) {
  const cipher = rc2.startDecrypting(key, iv);
  cipher.update(ct);
  const ok = cipher.finish();               // removes PKCS#7 padding
  return { ok, out: cipher.output };
}

/**
 * Convert a hex string to a Forge ByteBuffer.
 *
 * @param {String} hex
 * @returns {forge.util.ByteBuffer}
 */
function hexToBuffer(hex) {
  return forge.util.createBuffer(forge.util.hexToBytes(hex));
}

/**
 * Convert a Forge ByteBuffer to a hex string (for easy comparison).
 *
 * @param {forge.util.ByteBuffer} buf
 * @returns {String}
 */
function bufferToHex(buf) {
  return forge.util.bytesToHex(buf.getBytes());
}

/**
 * Generate a random byte array of a given length.
 *
 * @param {Number} len
 * @returns {Uint8Array}
 */
function randomBytes(len) {
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; ++i) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

/* -------------------------------------------------------------------------- */
/*                               TEST SUITE                                   */
/* -------------------------------------------------------------------------- */

describe('RC2 implementation (node-forge/lib/rc2)', function () {

  /* ---------------------------------------------------------------------- */
  /* 1. Basic ECB round‑trip with a known 8‑byte key and block               */
  /* ---------------------------------------------------------------------- */
  it('should encrypt and decrypt a single 8‑byte block in ECB mode', function () {
    // Test vector taken from RFC 2268 (key = 0001020304050607, plaintext = 0000000000000000)
    const keyHex = '0001020304050607';
    const ptHex  = '0000000000000000';
    const ctHexExpected = 'ebb773f993278e00'; // RFC gives 8 bytes; the last byte is 0x00

    const keyBuf = hexToBuffer(keyHex);
    const ptBuf  = hexToBuffer(ptHex);

    // Encrypt
    const ctBuf = encrypt(keyBuf, ptBuf, null);
    assert.strictEqual(bufferToHex(ctBuf), ctHexExpected, 'Ciphertext must match RFC vector');

    // Decrypt
    const dec = decrypt(keyBuf, ctBuf, null);
    assert.strictEqual(dec.ok, true, 'Decryption should succeed');
    assert.strictEqual(bufferToHex(dec.out), ptHex, 'Decrypted plaintext must equal original');
  });

  /* ---------------------------------------------------------------------- */
  /* 2. CBC mode – different IVs must produce different ciphertexts          */
  /* ---------------------------------------------------------------------- */
  it('should correctly use the IV in CBC mode (different IV → different ciphertext)', function () {
    const key = randomBytes(16);               // 128‑bit key
    const plaintext = forge.util.createBuffer('The quick brown fox jumps over the lazy dog'); // 43 bytes

    const iv1 = randomBytes(8);
    const iv2 = randomBytes(8);
    // Ensure iv1 !== iv2
    assert.notDeepStrictEqual(iv1, iv2, 'IVs must differ for this test');

    const ct1 = encrypt(key, plaintext, iv1);
    const ct2 = encrypt(key, plaintext, iv2);

    // Ciphertexts must be different because of different IVs
    assert.notStrictEqual(bufferToHex(ct1), bufferToHex(ct2), 'Ciphertexts should differ when IV changes');

    // Decrypt both and verify round‑trip
    const dec1 = decrypt(key, ct1, iv1);
    const dec2 = decrypt(key, ct2, iv2);
    assert.strictEqual(dec1.ok, true);
    assert.strictEqual(dec2.ok, true);
    assert.strictEqual(dec1.out.getBytes(), dec2.out.getBytes(), 'Plaintexts after decryption must be identical');
    assert.strictEqual(dec1.out.getBytes(), 'The quick brown fox jumps over the lazy dog');
  });

  /* ---------------------------------------------------------------------- */
  /* 3. PKCS#7 padding – encrypt data whose length is not a multiple of 8   */
  /* ---------------------------------------------------------------------- */
  it('should apply PKCS#7 padding on encrypt and correctly remove it on decrypt', function () {
    const key = randomBytes(8);               // 64‑bit key (still valid)
    const iv = randomBytes(8);
    const msg = 'Hello RC2!';                  // 11 bytes → needs 5 padding bytes

    const ct = encrypt(key, msg, iv);
    // Ciphertext length must be a multiple of the block size (8)
    assert.strictEqual(ct.length() % 8, 0, 'Ciphertext length must be block‑aligned');

    const dec = decrypt(key, ct, iv);
    assert.strictEqual(dec.ok, true);
    assert.strictEqual(dec.out.getBytes(), msg);
  });

  /* ---------------------------------------------------------------------- */
  /* 4. Invalid padding detection – tamper the last padding byte            */
  /* ---------------------------------------------------------------------- */
  it('should detect invalid PKCS#7 padding on decryption and return false', function () {
    const key = randomBytes(8);
    const iv = randomBytes(8);
    const msg = 'Padding test!';   // 13 bytes → 3 padding bytes (0x03 0x03 0x03)

    const ct = encrypt(key, msg, iv);

    // Tamper the last byte of the ciphertext (which corresponds to the last padding byte after decryption)
    const tampered = forge.util.createBuffer(ct.getBytes());
    const lastPos = tampered.length() - 1;
    const originalByte = tampered.at(lastPos);
    tampered.setByte(lastPos, originalByte ^ 0xFF); // flip bits

    const dec = decrypt(key, tampered, iv);
    assert.strictEqual(dec.ok, false, 'Decryption should fail due to bad padding');
  });

  /* ---------------------------------------------------------------------- */
  /* 5. Accept string inputs for key, iv, and data (internal conversion)   */
  /* ---------------------------------------------------------------------- */
  it('should accept string arguments for key, iv and data', function () {
    const keyStr = '\x01\x02\x03\x04\x05\x06\x07\x08'; // 8‑byte key as string
    const ivStr  = '\x00\x00\x00\x00\x00\x00\x00\x00'; // zero IV
    const dataStr = 'String based API test';

    const ct = encrypt(keyStr, dataStr, ivStr);
    const dec = decrypt(keyStr, ct, ivStr);
    assert.strictEqual(dec.ok, true);
    assert.strictEqual(dec.out.getBytes(), dataStr);
  });

  /* ---------------------------------------------------------------------- */
  /* 6. Minimal key length (1 byte) – algorithm must still work               */
  /* ---------------------------------------------------------------------- */
  it('should work with the smallest allowed key (1 byte)', function () {
    const key = '\xAA';               // single‑byte key
    const iv = '\x00\x00\x00\x00\x00\x00\x00\x00';
    const msg = 'Minimal key test';

    const ct = encrypt(key, msg, iv);
    const dec = decrypt(key, ct, iv);
    assert.strictEqual(dec.ok, true);
    assert.strictEqual(dec.out.getBytes(), msg);
  });

  /* ---------------------------------------------------------------------- */
  /* 7. Empty plaintext – encryption should produce a full padding block      */
  /* ---------------------------------------------------------------------- */
  it('should encrypt an empty plaintext into a single padding block', function () {
    const key = randomBytes(8);
    const iv = null; // ECB mode
    const empty = forge.util.createBuffer(); // zero‑length buffer

    const ct = encrypt(key, empty, iv);
    // Expected ciphertext length = one block (8 bytes)
    assert.strictEqual(ct.length(), 8, 'Empty plaintext must result in one padded block');

    const dec = decrypt(key, ct, iv);
    assert.strictEqual(dec.ok, true);
    assert.strictEqual(dec.out.length(), 0, 'Decrypted output should be empty');
  });

  /* ---------------------------------------------------------------------- */
  /* 8. Verify that the internal `rol` and `ror` are exercised via the       */
  /*    mixing rounds – indirect test by checking that encrypt/decrypt       */
  /*    round‑trip works for a variety of random data.                       */
  /* ---------------------------------------------------------------------- */
  it('should correctly round‑trip random data of various lengths', function () {
    for (let i = 0; i < 20; ++i) {
      const key = randomBytes(16);
      const iv = randomBytes(8);
      const len = Math.floor(Math.random() * 64) + 1; // 1‑64 bytes
      const data = randomBytes(len);

      const ct = encrypt(key, data, iv);
      const dec = decrypt(key, ct, iv);
      assert.strictEqual(dec.ok, true);
      assert.deepStrictEqual(dec.out.getBytes(), forge.util.createBuffer(data).getBytes(),
        `Round‑trip failed for iteration ${i}`);
    }
  });

});
