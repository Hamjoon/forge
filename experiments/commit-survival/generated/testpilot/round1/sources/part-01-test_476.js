let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.rc2.startDecrypting', function(done) {
        // Prepare key, IV and plaintext
        const forge = node_forge;
        const key = forge.util.createBuffer('mysecretkey'); // RC2 key (any length up to 128 bits)
        const iv = forge.util.createBuffer('12345678');      // 8‑byte IV for RC2
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption ----------
        // Create an output buffer for the ciphertext
        const encOutput = forge.util.createBuffer();
        // Start the RC2 encryption stream
        const encryptor = forge.rc2.startEncrypting(key, iv, encOutput);
        // Feed the plaintext (as a buffer) into the encryptor
        encryptor.update(forge.util.createBuffer(plaintext));
        // Finalize encryption
        encryptor.finish();
        // Retrieve the ciphertext bytes
        const ciphertext = encOutput.getBytes();

        // ---------- Decryption ----------
        // Create an output buffer for the decrypted data
        const decOutput = forge.util.createBuffer();
        // Start the RC2 decryption stream
        const decryptor = forge.rc2.startDecrypting(key, iv, decOutput);
        // Feed the ciphertext into the decryptor
        decryptor.update(forge.util.createBuffer(ciphertext));
        // Finalize decryption
        decryptor.finish();
        // Retrieve the decrypted plaintext
        const decrypted = decOutput.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});