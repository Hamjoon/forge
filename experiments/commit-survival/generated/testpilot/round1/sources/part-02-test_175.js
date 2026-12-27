let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.aes.createEncryptionCipher', function(done) {
        // Fixed plaintext for reproducibility
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Generate a random 128‑bit key and a random IV (AES block size = 16 bytes)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // ---------- Encryption ----------
        // Create the AES encryption cipher (CBC mode is the default)
        const encryptCipher = node_forge.aes.createEncryptionCipher(key, 'CBC');
        encryptCipher.start(iv);
        // Feed the plaintext into the cipher
        encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
        // Finalize encryption
        encryptCipher.finish();

        // The encrypted data as raw bytes
        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption ----------
        // Create the matching AES decryption cipher
        const decryptCipher = node_forge.aes.createDecryptionCipher(key, 'CBC');
        decryptCipher.start(iv);
        // Feed the encrypted bytes into the decryption cipher
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        // Finalize decryption
        decryptCipher.finish();

        // Convert the decrypted output back to a UTF‑8 string
        const decrypted = decryptCipher.output.toString('utf8');

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});