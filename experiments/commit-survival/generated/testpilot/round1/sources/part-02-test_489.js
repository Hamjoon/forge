let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.rc2.createDecryptionCipher', function(done) {
        // Prepare key, iv and plaintext
        const key = '0123456789abcdef'; // 16‑byte key (128‑bit)
        const iv = node_forge.random.getBytesSync(8); // RC2 uses 8‑byte IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        // Create an RC2 encryption cipher (explicit bits = 64)
        const encryptCipher = node_forge.rc2.createEncryptionCipher(key, 64);
        encryptCipher.start({iv: iv});
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptSuccess = encryptCipher.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption ----------
        // Create an RC2 decryption cipher with the same key and bits
        const decryptCipher = node_forge.rc2.createDecryptionCipher(key, 64);
        decryptCipher.start({iv: iv});
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptSuccess = decryptCipher.finish();
        assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();

        // Verify that decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});