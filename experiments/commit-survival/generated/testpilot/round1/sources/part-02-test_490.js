let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.rc2.createDecryptionCipher', function (done) {
    // Prepare key, iv and plaintext
    const key = '0123456789abcdef';               // 16‑byte key (128‑bit)
    const ivBytes = forge.random.getBytesSync(8); // RC2 uses an 8‑byte IV
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    // Create an RC2 encryption cipher (explicit bits = 64)
    const encryptCipher = forge.rc2.createEncryptionCipher(key, 64);
    // `iv` must be a ByteBuffer, not a raw string
    encryptCipher.start({ iv: forge.util.createBuffer(ivBytes) });
    encryptCipher.update(forge.util.createBuffer(plaintext));
    const encryptSuccess = encryptCipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    // Create an RC2 decryption cipher with the same key and bits
    const decryptCipher = forge.rc2.createDecryptionCipher(key, 64);
    // Provide the same IV again as a fresh ByteBuffer
    decryptCipher.start({ iv: forge.util.createBuffer(ivBytes) });
    decryptCipher.update(forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decryptCipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // Verify that decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    done();
  });
});