let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.createCipher', function(done) {
        // Prepare a deterministic key and IV
        const password = 'test-password';
        const salt = node_forge.random.getBytesSync(8);
        const key = node_forge.pkcs5.pbkdf2(password, salt, 1, 16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16); // 128‑bit IV for AES-CBC

        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---- Encryption using createCipher ----
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptSuccess = cipher.finish();
        assert.strictEqual(encryptSuccess, true, 'Cipher.finish() should return true');
        const encrypted = cipher.output.getBytes();

        // ---- Decryption using createDecipher ----
        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encrypted));
        const decryptSuccess = decipher.finish();
        assert.strictEqual(decryptSuccess, true, 'Decipher.finish() should return true');
        const decrypted = decipher.output.getBytes();

        // Verify that decrypted data matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        // ---- Unsupported algorithm should throw ----
        assert.throws(
            () => node_forge.cipher.createCipher('UNSUPPORTED-ALG', key),
            /Unsupported algorithm/,
            'Creating a cipher with an unsupported algorithm should throw'
        );

        done();
    });
});