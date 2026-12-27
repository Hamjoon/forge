let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.encrypt', function(done) {
        // Prepare key, iv and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(12); // 96‑bit IV (recommended for GCM)
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const cipher = node_forge.cipher.createCipher('AES-GCM', key);
        // start the cipher with the IV; we also set additional authenticated data (AAD) to test that path
        const aad = 'some additional data';
        cipher.start({
            iv: iv,
            additionalData: aad, // optional AAD
            tagLength: 128 // 16‑byte authentication tag
        });
        // feed the plaintext
        cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
        // finish returns true on success; this internally calls the GCM encrypt method
        const encryptSuccess = cipher.finish();
        assert.ok(encryptSuccess, 'cipher.finish() should return true');

        // retrieve encrypted bytes and authentication tag
        const encrypted = cipher.output.getBytes();          // binary ciphertext
        const tag = cipher.mode.tag.getBytes();              // GCM tag (binary)

        // ---------- Decryption ----------
        const decipher = node_forge.cipher.createDecipher('AES-GCM', key);
        decipher.start({
            iv: iv,
            additionalData: aad,
            tag: tag
        });
        decipher.update(node_forge.util.createBuffer(encrypted));
        const decryptSuccess = decipher.finish();
        assert.ok(decryptSuccess, 'decipher.finish() should return true');

        // retrieve decrypted plaintext (decode from UTF‑8)
        const decrypted = node_forge.util.decodeUtf8(decipher.output.getBytes());

        // Verify that the round‑trip yields the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});