let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.des.Algorithm.prototype.initialize', function(done) {
        // Known DES test vector (ECB, single block)
        const keyHex = '0123456789ABCDEF';
        const plaintextHex = '0123456789ABCDEF';
        const expectedCipherHex = '85E813540F0AB405';

        // Convert hex strings to byte strings used by node-forge
        const key = node_forge.util.hexToBytes(keyHex);
        const plaintext = node_forge.util.hexToBytes(plaintextHex);

        // Create a new DES algorithm instance and initialise it with the key
        const alg = new node_forge.des.Algorithm();
        alg.initialize({ key: key });

        // Encrypt the plaintext block
        const block = node_forge.util.createBuffer(plaintext);
        const encrypted = alg.encrypt(block);

        // Convert the encrypted result back to hex for comparison
        const encryptedHex = node_forge.util.bytesToHex(
            typeof encrypted.getBytes === 'function' ? encrypted.getBytes() : encrypted
        ).toUpperCase();

        // Verify that the output matches the expected ciphertext
        assert.strictEqual(encryptedHex, expectedCipherHex);
        done();
    });
});