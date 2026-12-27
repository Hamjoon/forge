let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.des.startDecrypting', function(done) {
        // Prepare a 8‑byte DES key and IV (DES uses 64‑bit blocks)
        const key = node_forge.util.createBuffer('01234567'); // 8 bytes
        const iv  = node_forge.util.createBuffer('12345678'); // 8 bytes

        // Plaintext we will encrypt and then decrypt
        const plaintext = 'HelloWorld!'; // length is a multiple of 8 for simplicity

        // ---------- Encryption using des.startEncrypting ----------
        // Create the encryptor (CBC mode is default)
        const encryptor = node_forge.des.startEncrypting(key, iv);
        // Feed the plaintext (as a buffer) into the encryptor
        encryptor.update(node_forge.util.createBuffer(plaintext));
        // Finalize encryption
        const encryptFinished = encryptor.finish();
        // The encrypted data is stored in encryptor.output
        assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');
        const encrypted = encryptor.output;

        // ---------- Decryption using des.startDecrypting ----------
        // Create the decryptor with the same key and IV
        const decryptor = node_forge.des.startDecrypting(key, iv);
        // Feed the encrypted data into the decryptor
        decryptor.update(encrypted);
        // Finalize decryption
        const decryptFinished = decryptor.finish();
        assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');

        // Retrieve the decrypted plaintext
        const decrypted = decryptor.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});