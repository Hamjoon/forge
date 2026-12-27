let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.rc2.createDecryptionCipher', function(done) {
        // Generate a random 128‑bit key
        const key = node_forge.random.getBytesSync(16);
        const bits = 128;
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---- Encryption ----------------------------------------------------
        const encryptCipher = node_forge.rc2.createEncryptionCipher(key, bits);
        encryptCipher.start();
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        encryptCipher.finish();
        const encrypted = encryptCipher.output.getBytes();

        // ---- Decryption ----------------------------------------------------
        const decryptCipher = node_forge.rc2.createDecryptionCipher(key, bits);
        decryptCipher.start();
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        decryptCipher.finish();
        const decrypted = decryptCipher.output.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});