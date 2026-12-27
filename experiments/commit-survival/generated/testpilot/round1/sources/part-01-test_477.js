let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.rc2.startDecrypting', function(done) {
        // Prepare test data
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(8);   // RC2 uses an 8‑byte IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---- Encryption (reference) ----
        const encryptCipher = node_forge.rc2.createEncryptionCipher(key, 128);
        encryptCipher.start(iv);
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = encryptCipher.finish();
        assert.ok(encryptFinished, 'Encryption should finish successfully');
        const encrypted = encryptCipher.output.getBytes();

        // ---- Decryption using startDecrypting ----
        // Create an output buffer that will receive the decrypted data
        const outputBuffer = node_forge.util.createBuffer();

        // Call the function under test
        const decryptCipher = node_forge.rc2.startDecrypting(key, iv, outputBuffer);
        // Feed the encrypted data into the cipher
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        const decryptFinished = decryptCipher.finish();
        assert.ok(decryptFinished, 'Decryption should finish successfully');

        // The output buffer should now contain the original plaintext
        const decrypted = outputBuffer.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        // Also verify that the returned object is a cipher with expected methods
        assert.ok(typeof decryptCipher.update === 'function', 'Returned object should have an update method');
        assert.ok(typeof decryptCipher.finish === 'function', 'Returned object should have a finish method');

        done();
    });
});