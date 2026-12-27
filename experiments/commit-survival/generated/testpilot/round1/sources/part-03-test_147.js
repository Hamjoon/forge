let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cfb.prototype.decrypt', function(done) {
        // Prepare key, iv and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit AES key
        const iv = node_forge.random.getBytesSync(16); // 128‑bit IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption (AES‑CFB) ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-CFB', key);
        encryptCipher.start({iv: iv});
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptSuccess = encryptCipher.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');

        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption (AES‑CFB) ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-CFB', key);
        decryptCipher.start({iv: iv});
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptSuccess = decryptCipher.finish();
        assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');

        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        // If we reach here, the internal CFB decrypt method worked as expected
        done();
    });
});