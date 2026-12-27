let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.rc2.createEncryptionCipher', function(done) {
        // Prepare a deterministic key and plaintext
        const key = '0123456789abcdef'; // 16‑byte key (128 bits)
        const bits = 128;               // effective key size
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Create the RC2 encryption cipher
        const encryptCipher = node_forge.rc2.createEncryptionCipher(key, bits);
        let encrypted = encryptCipher.update(plaintext, 'utf8', 'binary');
        encrypted += encryptCipher.finish('binary');

        // Create the RC2 decryption cipher
        const decryptCipher = node_forge.rc2.createDecryptionCipher(key, bits);
        let decrypted = decryptCipher.update(encrypted, 'binary', 'utf8');
        decrypted += decryptCipher.finish('utf8');

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});