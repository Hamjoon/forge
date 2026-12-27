let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ctr', function(done) {
        // Generate a random 128‑bit key and a random 128‑bit IV (nonce)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // Plain‑text to encrypt/decrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption using AES‑CTR ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-CTR', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        encryptCipher.finish();
        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption using AES‑CTR ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-CTR', key);
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const success = decryptCipher.finish();
        const decryptedText = decryptCipher.output.toString();

        // Verify that decryption succeeded and matches the original plaintext
        assert.strictEqual(success, true, 'Decryption should succeed');
        assert.strictEqual(decryptedText, plaintext, 'Decrypted text should equal original plaintext');

        done();
    });
});