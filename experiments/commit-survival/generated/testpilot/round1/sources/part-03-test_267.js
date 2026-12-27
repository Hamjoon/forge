let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.des.createDecryptionCipher', function(done) {
        // Prepare key, IV and mode
        var key = node_forge.random.getBytesSync(8); // DES key is 8 bytes
        var iv = node_forge.random.getBytesSync(8); // IV for CBC mode
        var mode = 'CBC';
        var plaintext = 'The quick brown fox jumps over the lazy dog';

        // Encrypt the plaintext using the matching encryption cipher
        var encryptCipher = node_forge.des.createEncryptionCipher(key, mode);
        encryptCipher.start(iv);
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        encryptCipher.finish();
        var encrypted = encryptCipher.output.getBytes();

        // Decrypt the ciphertext using the decryption cipher under test
        var decryptCipher = node_forge.des.createDecryptionCipher(key, mode);
        decryptCipher.start(iv);
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        var success = decryptCipher.finish();
        var decrypted = decryptCipher.output.getBytes();

        // Verify that decryption succeeded and matches the original plaintext
        assert.strictEqual(success, true);
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});