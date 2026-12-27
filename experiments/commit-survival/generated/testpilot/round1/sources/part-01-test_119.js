let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.algorithms[\'3DES-CFB\']', function(done) {
        // Retrieve the factory function for the 3DES-CFB algorithm
        const algFactory = node_forge.cipher.algorithms['3DES-CFB'];
        assert.strictEqual(typeof algFactory, 'function', 'Factory should be a function');

        // Create an instance of the algorithm
        const alg = algFactory();
        assert.ok(alg, 'Algorithm instance should be truthy');

        // Verify expected properties of the algorithm instance
        // The underlying implementation names the algorithm "CFB"
        // (the specific 3DES key handling is done elsewhere).
        assert.strictEqual(alg.name, 'CFB', 'Algorithm name should be CFB');

        // DES block size is 8 bytes
        assert.strictEqual(alg.blockSize, 8, 'Block size should be 8');

        // Ensure encrypt/decrypt block functions exist
        assert.strictEqual(typeof alg.encryptBlock, 'function', 'encryptBlock should be a function');
        assert.strictEqual(typeof alg.decryptBlock, 'function', 'decryptBlock should be a function');

        done();
    });
});