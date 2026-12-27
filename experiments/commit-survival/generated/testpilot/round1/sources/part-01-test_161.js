let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ofb.prototype.start', function(done) {
        // generate a random 128‑bit key and IV
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // plaintext to encrypt/decrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ----- Encryption using AES‑OFB -----
        const encryptCipher = node_forge.cipher.createCipher('AES-OFB', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptOk = encryptCipher.finish();
        assert.strictEqual(encryptOk, true, 'encryption should finish successfully');

        const encryptedBytes = encryptCipher.output.getBytes();

        // ----- Decryption using AES‑OFB -----
        const decryptCipher = node_forge.cipher.createDecipher('AES-OFB', key);
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptOk = decryptCipher.finish();
        assert.strictEqual(decryptOk, true, 'decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'decrypted text should equal original plaintext');

        done();
    });
});