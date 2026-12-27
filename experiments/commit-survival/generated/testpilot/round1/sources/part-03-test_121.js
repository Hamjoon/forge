let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.BlockCipher.prototype.finish', function(done) {
        // Prepare key, IV and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16);  // 128‑bit IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-CBC', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        // finish() should return true and apply PKCS#7 padding by default
        const encryptFinished = encryptCipher.finish();
        assert.strictEqual(encryptFinished, true, 'Encryption finish should return true');

        const ciphertext = encryptCipher.output.getBytes();

        // ---------- Decryption ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(ciphertext));
        // finish() should also return true and remove padding
        const decryptFinished = decryptCipher.finish();
        assert.strictEqual(decryptFinished, true, 'Decryption finish should return true');

        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

        done();
    });
});