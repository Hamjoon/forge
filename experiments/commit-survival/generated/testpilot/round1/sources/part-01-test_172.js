let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.decrypt', function(done) {
        // Generate a random key and IV
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(12);  // 96‑bit IV (recommended for GCM)

        // Plaintext to encrypt/decrypt
        const plaintext = 'Hello World!';

        // ---------- Encryption (AES‑GCM) ----------
        const encryptor = node_forge.cipher.createCipher('AES-GCM', key);
        encryptor.start({ iv: iv });
        encryptor.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = encryptor.finish();
        assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');

        const encryptedBytes = encryptor.output.getBytes();
        // GCM authentication tag is stored on the mode object after finish()
        const authTag = encryptor.mode.tag.getBytes();

        // ---------- Decryption (AES‑GCM) ----------
        const decryptor = node_forge.cipher.createDecipher('AES-GCM', key);
        decryptor.start({ iv: iv, tag: authTag });
        decryptor.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptFinished = decryptor.finish();

        // The internal GCM decrypt method is exercised during the update/finalize steps.
        assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');

        const decryptedText = decryptor.output.getBytes();
        assert.strictEqual(decryptedText, plaintext, 'Decrypted text must match the original plaintext');

        done();
    });
});