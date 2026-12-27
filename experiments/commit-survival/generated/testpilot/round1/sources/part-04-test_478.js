let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.rc2.createEncryptionCipher', function(done) {
        // Prepare a deterministic key and IV for reproducibility
        const keyBytes = '0123456789abcdef'; // 16‑byte key (128‑bit)
        const key = node_forge.util.createBuffer(keyBytes);
        const bits = 128; // RC2 key size in bits

        // Simple IV (8 bytes for RC2 block size)
        const iv = node_forge.util.createBuffer('\0\0\0\0\0\0\0\0');

        // Plaintext to encrypt
        const plaintext = 'Hello, RC2!';

        // ----- Encryption -----
        const encryptCipher = node_forge.rc2.createEncryptionCipher(key, bits);
        encryptCipher.start(iv);
        const encryptedPart = encryptCipher.update(node_forge.util.createBuffer(plaintext), 'utf8');
        encryptCipher.finish();

        // Gather encrypted bytes
        const encryptedBytes = encryptedPart.getBytes();

        // ----- Decryption -----
        const decryptCipher = node_forge.rc2.createDecryptionCipher(key, bits);
        decryptCipher.start(iv);
        const decryptedPart = decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        decryptCipher.finish();

        // Convert decrypted buffer back to string
        const decryptedText = decryptedPart.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decryptedText, plaintext);
        done();
    });
});