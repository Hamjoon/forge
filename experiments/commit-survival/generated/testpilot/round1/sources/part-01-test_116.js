let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'DES-OFB\']', function(done) {
        // Retrieve the factory for the DES-OFB algorithm
        const desOfbFactory = node_forge.cipher.algorithms['DES-OFB'];
        assert.strictEqual(typeof desOfbFactory, 'function', 'Factory should be a function');

        // Create an instance of the algorithm
        const alg = desOfbFactory();

        // Verify that the algorithm instance has the expected name.
        // In current versions of node‑forge the name property is just 'OFB'.
        assert.strictEqual(alg.name, 'OFB', 'Algorithm name should be OFB');

        // Some versions expose a `mode` property, others do not.
        // If it exists, it should be 'OFB'.
        if ('mode' in alg) {
            assert.strictEqual(alg.mode, 'OFB', 'Algorithm mode should be OFB');
        }

        // The algorithm should expose encryption/decryption capabilities.
        // Different versions of node-forge expose either encrypt/decrypt or encryptBlock/decryptBlock.
        const hasEncrypt = typeof alg.encrypt === 'function' || typeof alg.encryptBlock === 'function';
        const hasDecrypt = typeof alg.decrypt === 'function' || typeof alg.decryptBlock === 'function';
        assert.ok(hasEncrypt, 'Algorithm should provide an encrypt method');
        assert.ok(hasDecrypt, 'Algorithm should provide a decrypt method');

        done();
    });
});