let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ofb.prototype.encrypt', function(done) {
        // Generate a random 128‑bit key and IV
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // Plaintext to encrypt
        const plaintext = 'Hello, OFB mode!';

        // --- Encryption using OFB mode ---
        const encryptCipher = node_forge.cipher.createCipher('AES-OFB', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = encryptCipher.finish();

        // Ensure encryption succeeded
        assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');

        // Capture the encrypted bytes
        const encryptedBytes = encryptCipher.output.getBytes();

        // --- Decryption using OFB mode (to verify encrypt works correctly) ---
        const decryptCipher = node_forge.cipher.createDecipher('AES-OFB', key);
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptFinished = decryptCipher.finish();

        // Ensure decryption succeeded
        assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');

        // Retrieve the decrypted plaintext
        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        // Additional sanity check: encrypted output length should equal plaintext length
        assert.strictEqual(encryptedBytes.length, plaintext.length, 'Encrypted output length should match input length');

        done();
    });
});