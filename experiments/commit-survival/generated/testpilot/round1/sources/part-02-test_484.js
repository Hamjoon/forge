let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.rc2.createDecryptionCipher', function(done) {
        // Prepare key, bits and IV
        const key = 'my-secret-key';
        const bits = 128;
        const iv = node_forge.random.getBytesSync(8); // RC2 block size is 8 bytes

        // Plaintext to encrypt/decrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---- Encryption using the corresponding encryption cipher ----
        const encryptCipher = node_forge.rc2.createEncryptionCipher(key, bits);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = encryptCipher.finish();
        assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');

        const encrypted = encryptCipher.output.getBytes();

        // ---- Decryption using the function under test ----
        const decryptCipher = node_forge.rc2.createDecryptionCipher(key, bits);
        // Verify that the cipher is indeed a decryption cipher
        assert.strictEqual(decryptCipher.encrypt, false, 'Cipher should be configured for decryption');

        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        const decryptFinished = decryptCipher.finish();
        assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();

        // The decrypted text should match the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});