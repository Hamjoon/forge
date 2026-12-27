let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.des.createDecryptionCipher', function(done) {
    // Generate a random 8‑byte DES key and IV
    const key = forge.random.getBytesSync(8);
    const iv = forge.random.getBytesSync(8);

    // Plaintext to encrypt/decrypt
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    const encryptCipher = forge.des.createEncryptionCipher(key);
    // `iv` must be a ByteBuffer – otherwise `iv.length()` (a method) is missing
    encryptCipher.start({ iv: forge.util.createBuffer(iv) });
    encryptCipher.update(forge.util.createBuffer(plaintext));
    const encryptSuccess = encryptCipher.finish();
    assert.ok(encryptSuccess, 'encryption should succeed');

    // Get the encrypted bytes
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    const decryptCipher = forge.des.createDecryptionCipher(key);
    decryptCipher.start({ iv: forge.util.createBuffer(iv) });
    decryptCipher.update(forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decryptCipher.finish();
    assert.ok(decryptSuccess, 'decryption should succeed');

    // Convert decrypted output back to a string
    const decrypted = decryptCipher.output.toString();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'decrypted text should equal original plaintext');

    done();
  });
});