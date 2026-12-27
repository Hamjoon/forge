let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.aes.createDecryptionCipher', function(done) {
        // Generate a random 128‑bit key and IV
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-CBC', key);
        encryptCipher.start({ iv: iv });
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        encryptCipher.finish();
        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- Decryption using aes.createDecryptionCipher ----------
        const decryptCipher = node_forge.aes.createDecryptionCipher(key, 'CBC');
        decryptCipher.start({ iv: iv });
        decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
        const finished = decryptCipher.finish();
        const decrypted = decryptCipher.output.getBytes();

        // Verify that decryption succeeded and matches the original plaintext
        assert.strictEqual(finished, true, 'Decryption should finish successfully');
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});