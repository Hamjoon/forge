let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.algorithms[\'AES-ECB\']', function(done) {
        // Prepare a 128‑bit key and a 16‑byte plaintext (AES block size)
        const keyBytes = node_forge.util.createBuffer('0123456789abcdef', 'utf8').bytes();
        const plaintext = 'Hello World!123'; // 16 characters = 16 bytes

        // --- Encryption using AES‑ECB ---
        const cipher = node_forge.cipher.createCipher('AES-ECB', keyBytes);
        cipher.start(); // ECB does not use an IV
        cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
        const encryptSuccess = cipher.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');

        const encryptedBytes = cipher.output.getBytes();

        // --- Decryption using AES‑ECB ---
        const decipher = node_forge.cipher.createDecipher('AES-ECB', keyBytes);
        decipher.start();
        decipher.update(node_forge.util.createBuffer(encryptedBytes, 'raw'));
        const decryptSuccess = decipher.finish();
        assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');

        const decryptedText = decipher.output.toString();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decryptedText, plaintext, 'Decrypted text should equal original plaintext');

        // Additionally, ensure the low‑level algorithm object exists
        const algo = node_forge.cipher.algorithms['AES-ECB']();
        assert.ok(algo, 'AES-ECB algorithm object should be instantiated');
        assert.strictEqual(typeof algo.encrypt, 'function', 'Algorithm should have an encrypt function');
        assert.strictEqual(typeof algo.decrypt, 'function', 'Algorithm should have a decrypt function');

        done();
    });
});