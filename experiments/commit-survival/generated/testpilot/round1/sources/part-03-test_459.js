/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.rc2.startEncrypting', function (done) {
    // Simple deterministic key/IV and plaintext
    const key = '0123456789abcdef'; // 16‑byte key (RC2 accepts up to 128‑bit)
    const iv = '12345678';          // 8‑byte IV (RC2 block size)
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    // startEncrypting returns a cipher object with update() and finish()
    const encryptor = forge.rc2.startEncrypting(key, iv);
    // feed the plaintext as a ByteStringBuffer
    encryptor.update(forge.util.createBuffer(plaintext));
    // finish() returns the encrypted data (usually a ByteStringBuffer)
    const encrypted = encryptor.finish();

    // Ensure we always pass a ByteStringBuffer to the decryptor
    const encryptedBuf = typeof encrypted === 'string'
      ? forge.util.createBuffer(encrypted)
      : encrypted;

    // ---------- Decryption ----------
    const decryptor = forge.rc2.startDecrypting(key, iv);
    decryptor.update(encryptedBuf);
    const decrypted = decryptor.finish();

    // Convert the decrypted result to a plain string for comparison
    const decryptedStr = typeof decrypted === 'string'
      ? decrypted
      : (decrypted.getBytes ? decrypted.getBytes() : decrypted.toString());

    // Verify that the round‑trip yields the original plaintext
    assert.strictEqual(decryptedStr, plaintext);
    done();
  });
});