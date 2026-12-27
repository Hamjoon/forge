let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ctr.prototype.encrypt', function(done) {
        // Generate a random 128‑bit key and a random 128‑bit IV
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // Plaintext to encrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ----- Encryption using AES‑CTR -----
        const encryptCipher = node_forge.cipher.createCipher('AES-CTR', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = encryptCipher.finish();

        // Ensure encryption reported success
        assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');

        // Get the encrypted bytes
        const encryptedBytes = encryptCipher.output.getBytes();

        // ----- Decryption using AES‑CTR -----
        const decryptCipher = node_forge.cipher.createDecipher('AES-CTR', key);
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptFinished = decryptCipher.finish();

        // Ensure decryption reported success
        assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');

        // Retrieve the decrypted plaintext
        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});