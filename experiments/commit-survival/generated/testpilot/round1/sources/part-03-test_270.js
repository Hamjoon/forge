let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.des.createDecryptionCipher', function(done) {
    // Generate a random 8‑byte DES key and IV
    const key = node_forge.random.getBytesSync(8);
    const iv = node_forge.random.getBytesSync(8);

    // Plaintext to encrypt/decrypt
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    const encryptCipher = node_forge.des.createEncryptionCipher(key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = encryptCipher.finish();
    assert.ok(encryptSuccess, 'encryption should succeed');

    // Get the encrypted bytes
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    const decryptCipher = node_forge.des.createDecryptionCipher(key);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decryptSuccess = decryptCipher.finish();
    assert.ok(decryptSuccess, 'decryption should succeed');

    // Convert decrypted output back to a string
    const decrypted = decryptCipher.output.toString();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'decrypted text should equal original plaintext');

    done();
  });
});