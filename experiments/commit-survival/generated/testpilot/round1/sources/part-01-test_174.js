let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.gcm.prototype.decrypt', function(done) {
        const forge = node_forge;

        // Generate key, IV and plaintext
        const key = forge.random.getBytesSync(16); // 128‑bit key
        const iv = forge.random.getBytesSync(12);  // 96‑bit IV (recommended for GCM)
        const plaintext = 'Hello GCM test!';

        // ---------- Encrypt with AES‑GCM ----------
        const encryptor = forge.cipher.createCipher('AES-GCM', key);
        encryptor.start({ iv: iv });
        encryptor.update(forge.util.createBuffer(plaintext));
        const encryptSuccess = encryptor.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');

        const ciphertext = encryptor.output.getBytes();
        const tag = encryptor.mode.tag.getBytes(); // authentication tag

        // ---------- Decrypt using the low‑level GCM decrypt method ----------
        const decryptor = forge.cipher.createDecipher('AES-GCM', key);
        decryptor.start({ iv: iv, tag: tag });

        // Prepare input and output buffers for the low‑level call
        const inputBuf = forge.util.createBuffer(ciphertext);
        const outputBuf = forge.util.createBuffer();

        // Call the prototype decrypt directly (this method does not return a value)
        decryptor.mode.decrypt(inputBuf, outputBuf, true);

        // Finish the decryption – this verifies the authentication tag and returns a boolean
        const decryptResult = decryptor.finish();

        // Verify that decrypt returned true and the plaintext matches
        assert.strictEqual(decryptResult, true, 'GCM decrypt should return true');
        assert.strictEqual(outputBuf.getBytes(), plaintext, 'Decrypted plaintext should match original');

        done();
    });
});