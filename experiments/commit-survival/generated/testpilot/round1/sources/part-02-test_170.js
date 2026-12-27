let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.aes.createEncryptionCipher', function(done) {
    // Prepare a known key, IV and plaintext
    const key = node_forge.random.getBytesSync(16); // 128‑bit key
    const iv = node_forge.random.getBytesSync(16); // 128‑bit IV
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---- Encryption ----
    const encryptCipher = node_forge.aes.createEncryptionCipher(key, 'CBC');
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = encryptCipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ---- Decryption ----
    const decryptCipher = node_forge.aes.createDecryptionCipher(key, 'CBC');
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decryptCipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

    done();
  });
});