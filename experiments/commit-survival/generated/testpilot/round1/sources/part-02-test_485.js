let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a shorter alias for readability

describe('test node_forge', function() {
    it('test node_forge.rc2.createDecryptionCipher', function(done) {
        // Prepare key, bits and IV
        const key = 'my-secret-key';
        const bits = 128;
        const iv = forge.random.getBytesSync(8); // RC2 block size is 8 bytes

        // Plaintext to encrypt/decrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---- Encryption using the corresponding encryption cipher ----
        const encryptCipher = forge.rc2.createEncryptionCipher(key, bits);
        // `iv` must be a ByteBuffer for the internal implementation
        encryptCipher.start({ iv: forge.util.createBuffer(iv) });
        encryptCipher.update(forge.util.createBuffer(plaintext));
        const encryptFinished = encryptCipher.finish();
        assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');

        const encrypted = encryptCipher.output.getBytes();

        // ---- Decryption using the function under test ----
        const decryptCipher = forge.rc2.createDecryptionCipher(key, bits);
        // Verify that the cipher is indeed a decryption cipher
        assert.strictEqual(decryptCipher.encrypt, false, 'Cipher should be configured for decryption');

        // `iv` must also be a ByteBuffer here
        decryptCipher.start({ iv: forge.util.createBuffer(iv) });
        decryptCipher.update(forge.util.createBuffer(encrypted));
        const decryptFinished = decryptCipher.finish();
        assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();

        // The decrypted text should match the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});