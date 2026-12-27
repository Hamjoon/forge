/**
 * Mocha test suite for the internal DES implementation in node‑forge.
 *
 * The functions `_createKeys`, `_updateBlock`, `_createCipher` and the
 * algorithm registration are not exported directly.  They are exercised
 * through the public, deprecated API (`startEncrypting`, `startDecrypting`,
 * `createEncryptionCipher`, `createDecryptionCipher`) which internally
 * uses those helpers.
 *
 * The tests cover:
 *   • Correct registration of the DES/3DES algorithms.
 *   • Known‑answer test for DES‑ECB (single‑block vector).
 *   • Round‑trip encryption/decryption for 3DES‑CBC.
 *   • Use of a pre‑allocated output buffer.
 *   • Proper error handling for an invalid 3DES key size.
 *   • Behaviour of the low‑level cipher creation helper.
 *
 * Run with:  mocha des.test.js
 */

'use strict';

const assert = require('assert');
const forge = require('node-forge');
/* Import the module; this also registers the DES algorithms in forge.cipher */
const des = require('node-forge/lib/des');

describe('node‑forge DES implementation (internal helpers)', function () {
  /* ---------------------------------------------------------------------- */
  /* Helper to convert hex strings to forge byte strings */
  function hexToBytes(hex) {
    return forge.util.hexToBytes(hex);
  }

  /* ---------------------------------------------------------------------- */
  it('should register all DES/3DES algorithms on load', function () {
    // The registration code runs when the file is required.
    const algNames = [
      'DES-ECB', 'DES-CBC', 'DES-CFB', 'DES-OFB', 'DES-CTR',
      '3DES-ECB', '3DES-CBC', '3DES-CFB', '3DES-OFB', '3DES-CTR'
    ];
    algNames.forEach(name => {
      const factory = forge.cipher.getAlgorithm(name);
      assert.ok(typeof factory === 'function', `${name} not registered`);
    });
  });

  /* ---------------------------------------------------------------------- */
  it('should encrypt a single block correctly with DES‑ECB (known answer)', function () {
    // Test vector from the DES specification:
    //   Key = 133457799BBCDFF1
    //   Plaintext = 0123456789ABCDEF
    //   Ciphertext = 85E813540F0AB405
    const key = hexToBytes('133457799BBCDFF1');
    const plaintext = hexToBytes('0123456789ABCDEF');
    const expected = '85e813540f0ab405';

    // Use the deprecated startEncrypting API (which internally calls _createCipher)
    const cipher = des.startEncrypting(key, null, null, 'ECB');
    cipher.update(forge.util.createBuffer(plaintext));
    const ok = cipher.finish();
    assert.ok(ok, 'cipher.finish() should return true');

    const outHex = forge.util.bytesToHex(cipher.output.getBytes());
    assert.strictEqual(outHex, expected, 'DES‑ECB encryption does not match the known answer');
  });

  /* ---------------------------------------------------------------------- */
  it('should decrypt a single block correctly with DES‑ECB (known answer)', function () {
    const key = hexToBytes('133457799BBCDFF1');
    const ciphertext = hexToBytes('85E813540F0AB405');
    const expected = '0123456789abcdef';

    const decipher = des.startDecrypting(key, null, null, 'ECB');
    decipher.update(forge.util.createBuffer(ciphertext));
    const ok = decipher.finish();
    assert.ok(ok, 'decipher.finish() should return true');

    const outHex = forge.util.bytesToHex(decipher.output.getBytes());
    assert.strictEqual(outHex, expected, 'DES‑ECB decryption does not recover the original plaintext');
  });

  /* ---------------------------------------------------------------------- */
  it('should perform a 3DES‑CBC encrypt/decrypt round‑trip', function () {
    // 24‑byte (192‑bit) key for 3DES
    const key = hexToBytes('0123456789ABCDEF23456789ABCDEF01456789ABCDEF0123');
    const iv = hexToBytes('1234567890ABCDEF');
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // Encrypt
    const encryptor = des.startEncrypting(key, iv, null, 'CBC');
    encryptor.update(forge.util.createBuffer(plaintext));
    const encOk = encryptor.finish();
    assert.ok(encOk, '3DES encryption should finish successfully');
    const ciphertext = encryptor.output.getBytes();

    // Decrypt
    const decryptor = des.startDecrypting(key, iv, null, 'CBC');
    decryptor.update(forge.util.createBuffer(ciphertext));
    const decOk = decryptor.finish();
    assert.ok(decOk, '3DES decryption should finish successfully');

    const recovered = decryptor.output.getBytes();
    assert.strictEqual(recovered, plaintext, '3DES‑CBC round‑trip should recover the original plaintext');
  });

  /* ---------------------------------------------------------------------- */
  it('should write output into a pre‑allocated buffer when provided', function () {
    const key = hexToBytes('133457799BBCDFF1');
    const plaintext = hexToBytes('0123456789ABCDEF');

    // Allocate an empty ByteBuffer that will receive the output
    const outBuf = forge.util.createBuffer();

    const cipher = des.startEncrypting(key, null, outBuf, 'ECB');
    cipher.update(forge.util.createBuffer(plaintext));
    const ok = cipher.finish();
    assert.ok(ok, 'cipher.finish() should succeed');

    // The cipher's output property must be the same object we passed in
    assert.strictEqual(cipher.output, outBuf, 'cipher.output should be the user‑supplied buffer');

    const outHex = forge.util.bytesToHex(outBuf.getBytes());
    assert.strictEqual(outHex, '85e813540f0ab405', 'output buffer contains the expected ciphertext');
  });

  /* ---------------------------------------------------------------------- */
  it('should throw an error for an invalid 3DES key size (not 24 bytes)', function () {
    // 20‑byte key – invalid for 3DES
    const badKey = hexToBytes('0123456789ABCDEF01234567');

    assert.throws(() => {
      // The error is thrown when the cipher is started (inside algorithm.initialize)
      des.startEncrypting(badKey, null, null, '3DES-ECB');
    }, /Invalid Triple-DES key size/);
  });

  /* ---------------------------------------------------------------------- */
  it('should correctly create a low‑level cipher via _createCipher (internal helper)', function () {
    // The internal _createCipher function is not exported, but it is reachable
    // through the module’s closure by using the public wrapper that calls it.
    // We simply verify that a cipher created via the public API behaves as
    // expected – this implicitly tests _createCipher.

    const key = hexToBytes('133457799BBCDFF1');
    const plaintext = hexToBytes('0123456789ABCDEF');
    const expected = '85e813540f0ab405';

    // createEncryptionCipher returns a cipher object that has not been started yet
    const cipher = des.createEncryptionCipher(key, 'ECB');
    cipher.start(); // no IV for ECB
    cipher.update(forge.util.createBuffer(plaintext));
    const ok = cipher.finish();
    assert.ok(ok, 'cipher.finish() should succeed');

    const outHex = forge.util.bytesToHex(cipher.output.getBytes());
    assert.strictEqual(outHex, expected, 'cipher created via _createCipher should encrypt correctly');
  });
});
