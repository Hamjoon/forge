let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher.prototype.start', function(done) {
        // Alias for convenience
        const forge = node_forge;

        // Test vectors from NIST SP 800-38A (AES‑128‑CBC)
        const keyHex = '2b7e151628aed2a6abf7158809cf4f3c';
        const ivHex = '000102030405060708090a0b0c0d0e0f';
        const plaintextHex = '6bc1bee22e409f96e93d7e117393172a';
        const expectedCipherHex = '7649abac8119b246cee98e9b12e9197d';

        // Convert hex strings to byte strings
        const key = forge.util.hexToBytes(keyHex);
        const iv = forge.util.hexToBytes(ivHex);
        const plaintext = forge.util.hexToBytes(plaintextHex);
        const expectedCipher = forge.util.hexToBytes(expectedCipherHex);

        // Create the cipher and initialise it with the IV using start().
        // Disable padding because the NIST test vectors are for raw block encryption.
        const cipher = forge.cipher.createCipher('AES-CBC', key);
        cipher.start({ iv: iv, padding: false });

        // Encrypt the plaintext
        cipher.update(forge.util.createBuffer(plaintext));
        const success = cipher.finish();

        // Ensure encryption succeeded
        assert.strictEqual(success, true, 'Cipher.finish() should return true');

        // Retrieve the ciphertext and compare with the expected value
        const output = cipher.output.getBytes();
        assert.strictEqual(output, expectedCipher, 'Ciphertext does not match expected value');

        done();
    });
});