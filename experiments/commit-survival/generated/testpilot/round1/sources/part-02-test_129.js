let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.BlockCipher.prototype.update', function(done) {
        // Known test vector for AES-128 ECB (NIST SP 800-38A)
        const keyHex = '000102030405060708090a0b0c0d0e0f';
        const plaintextHex = '00112233445566778899aabbccddeeff';
        const expectedCipherHex = '69c4e0d86a7b0430d8cdb78070b4c55a';

        // Convert hex strings to binary bytes
        const key = node_forge.util.hexToBytes(keyHex);
        const plaintext = node_forge.util.hexToBytes(plaintextHex);

        // Create an AES-ECB cipher (no IV needed for ECB)
        const cipher = node_forge.cipher.createCipher('AES-ECB', key);
        // Disable padding so we get exactly one block of ciphertext
        cipher.start({ padding: false });

        // Encrypt the single block
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();

        // Retrieve the encrypted output
        const encrypted = cipher.output.getBytes();

        // Verify that the output matches the expected ciphertext
        assert.strictEqual(node_forge.util.bytesToHex(encrypted), expectedCipherHex);
        done();
    });
});