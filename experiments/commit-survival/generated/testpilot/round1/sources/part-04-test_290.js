let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.des.startEncrypting', function(done) {
        // DES test vector (ECB/CBC with zero IV)
        const keyHex = '133457799BBCDFF1';
        const plaintextHex = '0123456789ABCDEF';
        const expectedCipherHex = '85E813540F0AB405';

        // Convert hex strings to byte strings
        const key = node_forge.util.hexToBytes(keyHex);
        const plaintext = node_forge.util.hexToBytes(plaintextHex);

        // Zero IV for CBC (same as ECB for the first block)
        const iv = node_forge.util.createBuffer('\x00\x00\x00\x00\x00\x00\x00\x00');

        // Output buffer that will receive the ciphertext
        const output = node_forge.util.createBuffer();

        // Use CBC mode (the first block is identical to ECB when IV is zero)
        const mode = node_forge.cipher.modes.cbc;

        // Initialise the low‑level encryptor
        const encrypt = node_forge.des.startEncrypting(key, iv, output, mode);

        // Encrypt a single block (DES block size = 8 bytes)
        const input = node_forge.util.createBuffer(plaintext);
        encrypt(input);

        // Retrieve the ciphertext as a hex string
        const resultHex = node_forge.util.bytesToHex(output.getBytes()).toUpperCase();

        // Verify that the ciphertext matches the known test vector
        assert.strictEqual(resultHex, expectedCipherHex);
        done();
    });
});