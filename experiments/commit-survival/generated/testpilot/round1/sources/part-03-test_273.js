let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.des.createDecryptionCipher', function(done) {
        // Prepare key, IV and plaintext
        const key = forge.random.getBytesSync(8); // DES key is 8 bytes
        const iv = forge.random.getBytesSync(8);  // IV for CBC mode is 8 bytes
        const plaintext = 'Hello World!';

        // ---------- Encryption ----------
        const encryptCipher = forge.des.createEncryptionCipher(key, 'CBC');
        // Wrap the IV in a Forge buffer – Forge expects a buffer with a length() method
        encryptCipher.start({ iv: forge.util.createBuffer(iv) });
        encryptCipher.update(forge.util.createBuffer(plaintext));
        const encryptionFinished = encryptCipher.finish();
        assert.strictEqual(encryptionFinished, true, 'Encryption should finish successfully');

        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption ----------
        const decryptCipher = forge.des.createDecryptionCipher(key, 'CBC');
        // Also wrap the IV for decryption
        decryptCipher.start({ iv: forge.util.createBuffer(iv) });
        decryptCipher.update(forge.util.createBuffer(encryptedBytes));
        const decryptionFinished = decryptCipher.finish();
        assert.strictEqual(decryptionFinished, true, 'Decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();

        // Verify that decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});