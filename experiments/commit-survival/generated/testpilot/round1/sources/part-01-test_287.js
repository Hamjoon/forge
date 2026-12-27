let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.des.createEncryptionCipher', function(done) {
        // Prepare a 8‑byte DES key and IV (both must be exactly 8 bytes)
        const key = node_forge.util.createBuffer('01234567', 'utf8'); // 8‑byte key
        const iv  = node_forge.util.createBuffer('12345678', 'utf8'); // 8‑byte IV

        // Choose a mode supported by node‑forge (CBC is common)
        const mode = 'CBC';

        // Create the encryption cipher, encrypt a known plaintext
        const encryptCipher = node_forge.des.createEncryptionCipher(key, mode);
        encryptCipher.start(iv);
        const plaintext = 'Hello World!';
        encryptCipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
        encryptCipher.finish();
        const encrypted = encryptCipher.output.getBytes();

        // Create the corresponding decryption cipher and decrypt the ciphertext
        const decryptCipher = node_forge.des.createDecryptionCipher(key, mode);
        decryptCipher.start(iv);
        decryptCipher.update(node_forge.util.createBuffer(encrypted, 'raw'));
        decryptCipher.finish();
        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});