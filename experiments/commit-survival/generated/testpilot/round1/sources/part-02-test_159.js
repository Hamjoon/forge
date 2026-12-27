let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ofb.prototype.encrypt', function(done) {
        // Fixed plaintext for reproducibility
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Generate a deterministic key and IV (16 bytes each for AES-128)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // --- Encryption using AES-OFB (which uses the OFB mode implementation) ---
        const cipher = node_forge.cipher.createCipher('AES-OFB', key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptSuccess = cipher.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

        const encryptedBytes = cipher.output.getBytes();

        // --- Decryption using the same key/IV ---
        const decipher = node_forge.cipher.createDecipher('AES-OFB', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptSuccess = decipher.finish();
        assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

        const decrypted = decipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});