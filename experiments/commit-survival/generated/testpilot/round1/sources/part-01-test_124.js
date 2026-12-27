let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.createDecipher', function(done) {
        // Generate a random 128‑bit key and IV
        var key = node_forge.random.getBytesSync(16);
        var iv = node_forge.random.getBytesSync(16);

        // Plaintext to encrypt/decrypt
        var plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        var cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        var encSuccess = cipher.finish();
        assert.strictEqual(encSuccess, true, 'Encryption should succeed');

        // Get the encrypted bytes
        var encryptedBytes = cipher.output.getBytes();

        // ---------- Decryption ----------
        var decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encryptedBytes));
        var decSuccess = decipher.finish();
        assert.strictEqual(decSuccess, true, 'Decryption should succeed');

        // Retrieve the decrypted plaintext
        var decrypted = decipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

        done();
    });
});