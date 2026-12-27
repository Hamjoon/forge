let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.gcm', function(done) {
        // Generate key, IV, plaintext and additional authenticated data (AAD)
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(12);  // 96‑bit IV (recommended for GCM)
        const plaintext = 'The quick brown fox jumps over the lazy dog';
        const aad = 'Additional authenticated data';

        // ---------- Encryption ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-GCM', key);
        encryptCipher.start({
            iv: iv,
            additionalData: aad,
            tagLength: 128 // 128‑bit authentication tag
        });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptSuccess = encryptCipher.finish();
        assert.ok(encryptSuccess, 'Encryption should finish successfully');

        const encrypted = encryptCipher.output.getBytes();
        const tag = encryptCipher.mode.tag.getBytes(); // authentication tag

        // Verify that the mode object returned by node_forge.cipher.modes.gcm
        // (used internally by createCipher) has the expected properties.
        assert.ok(encryptCipher.mode, 'Cipher should have a mode object');
        assert.strictEqual(typeof encryptCipher.mode.start, 'function', 'Mode should have a start method');
        assert.strictEqual(typeof encryptCipher.mode.encrypt, 'function', 'Mode should have an encrypt method');
        assert.strictEqual(typeof encryptCipher.mode.decrypt, 'function', 'Mode should have a decrypt method');
        assert.ok(encryptCipher.mode.tag, 'Mode should expose a tag after encryption');

        // ---------- Decryption ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-GCM', key);
        decryptCipher.start({
            iv: iv,
            additionalData: aad,
            tagLength: 128,
            tag: tag
        });
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        const decryptSuccess = decryptCipher.finish();
        assert.ok(decryptSuccess, 'Decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});