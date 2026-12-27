let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.rc2.createEncryptionCipher', function(done) {
        // Prepare a deterministic key and IV for reproducibility
        const keyBytes = '0123456789abcdef'; // 16‑byte key (128‑bit)
        const key = forge.util.createBuffer(keyBytes);
        const bits = 128; // RC2 key size in bits

        // Simple IV (8 bytes for RC2 block size)
        const iv = forge.util.createBuffer('\0\0\0\0\0\0\0\0');

        // Plaintext to encrypt
        const plaintext = 'Hello, RC2!';

        // ----- Encryption -----
        const encryptCipher = forge.rc2.createEncryptionCipher(key, bits);
        encryptCipher.start(iv);
        // feed the plaintext (as a buffer) into the cipher
        encryptCipher.update(forge.util.createBuffer(plaintext), 'utf8');
        encryptCipher.finish();

        // Gather encrypted bytes from the cipher's output buffer
        const encryptedBytes = encryptCipher.output.getBytes();

        // ----- Decryption -----
        const decryptCipher = forge.rc2.createDecryptionCipher(key, bits);
        decryptCipher.start(iv);
        // feed the encrypted bytes (as a buffer) into the decipher
        decryptCipher.update(forge.util.createBuffer(encryptedBytes));
        decryptCipher.finish();

        // Retrieve the decrypted text from the decipher's output buffer
        const decryptedText = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decryptedText, plaintext);
        done();
    });
});