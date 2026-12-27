let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.des.createEncryptionCipher', function(done) {
        // Generate a random DES key (8 bytes) and IV (8 bytes)
        const key = node_forge.random.getBytesSync(8);
        const iv = node_forge.random.getBytesSync(8);

        // Plain‑text to encrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const encryptCipher = node_forge.des.createEncryptionCipher(key, 'CBC');
        encryptCipher.start(iv);
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encFinished = encryptCipher.finish();
        assert.ok(encFinished, 'Encryption should finish successfully');

        // Get the encrypted bytes
        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption ----------
        const decryptCipher = node_forge.des.createDecryptionCipher(key, 'CBC');
        decryptCipher.start(iv);
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decFinished = decryptCipher.finish();
        assert.ok(decFinished, 'Decryption should finish successfully');

        // Get the decrypted bytes and compare with the original plaintext
        const decrypted = decryptCipher.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});