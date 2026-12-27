let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.des.createDecryptionCipher', function(done) {
        // Prepare key, IV and plaintext
        const key = node_forge.random.getBytesSync(8); // DES key is 8 bytes
        const iv = node_forge.random.getBytesSync(8);  // IV for CBC mode is 8 bytes
        const plaintext = 'Hello World!';

        // ---------- Encryption ----------
        const encryptCipher = node_forge.des.createEncryptionCipher(key, 'CBC');
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptionFinished = encryptCipher.finish();
        assert.strictEqual(encryptionFinished, true, 'Encryption should finish successfully');

        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption ----------
        const decryptCipher = node_forge.des.createDecryptionCipher(key, 'CBC');
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptionFinished = decryptCipher.finish();
        assert.strictEqual(decryptionFinished, true, 'Decryption should finish successfully');

        const decrypted = decryptCipher.output.getBytes();

        // Verify that decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});