let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.gcm.prototype.decrypt', function(done) {
        // Generate key, IV and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(12); // 96‑bit IV (recommended for GCM)
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-GCM', key);
        encryptCipher.start({iv: iv});
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = encryptCipher.finish();
        assert.ok(encryptFinished, 'Encryption should finish successfully');

        const encryptedBytes = encryptCipher.output.getBytes();
        const tag = encryptCipher.mode.tag.getBytes(); // authentication tag

        // ---------- Decryption ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-GCM', key);
        decryptCipher.start({iv: iv, tag: tag});
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptFinished = decryptCipher.finish();

        // The internal GCM `decrypt` method is exercised when `finish` is called.
        assert.ok(decryptFinished, 'Decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});