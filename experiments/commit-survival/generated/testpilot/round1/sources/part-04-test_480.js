let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.rc2.createEncryptionCipher', function(done) {
        try {
            // Prepare deterministic inputs
            const key = node_forge.random.getBytesSync(16); // 128‑bit key
            const iv = node_forge.random.getBytesSync(8);   // RC2 uses an 8‑byte IV
            const plaintext = 'The quick brown fox jumps over the lazy dog';

            // ----- Encryption -----
            // bits parameter is optional; we explicitly pass 128 to test the overload
            const encryptCipher = node_forge.rc2.createEncryptionCipher(key, 128);
            encryptCipher.start(iv);
            encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
            const encryptSuccess = encryptCipher.finish();
            assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');

            // Get the encrypted bytes
            const encryptedBytes = encryptCipher.output.getBytes();

            // ----- Decryption -----
            const decryptCipher = node_forge.rc2.createDecryptionCipher(key, 128);
            decryptCipher.start(iv);
            decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
            const decryptSuccess = decryptCipher.finish();
            assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

            // Convert decrypted output back to a string
            const decrypted = decryptCipher.output.toString('utf8');

            // Verify that the decrypted text matches the original plaintext
            assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

            done();
        } catch (err) {
            done(err);
        }
    });
});