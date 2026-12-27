let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ofb', function(done) {
        // Generate a random 128‑bit key and IV
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // Plaintext to encrypt
        const plaintext = 'Hello OFB Mode!';

        // ----- Encryption using AES‑OFB -----
        const encryptCipher = node_forge.cipher.createCipher('AES-OFB', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        encryptCipher.finish();
        const encrypted = encryptCipher.output.getBytes();

        // ----- Decryption using AES‑OFB -----
        const decryptCipher = node_forge.cipher.createDecipher('AES-OFB', key);
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        decryptCipher.finish();
        const decrypted = decryptCipher.output.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});