let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.aes.Algorithm', function(done) {
        // Create a valid AES algorithm instance with CBC mode
        const alg = node_forge.aes.Algorithm('AES', 'CBC');
        // Basic sanity checks
        assert.ok(alg, 'Algorithm should be created');
        assert.equal(typeof alg.encrypt, 'function', 'encrypt should be a function');
        assert.equal(typeof alg.decrypt, 'function', 'decrypt should be a function');
        // AES block size is 16 bytes
        assert.equal(alg.blockSize, 16, 'blockSize should be 16 for AES');

        // Requesting an unsupported mode should throw an error
        assert.throws(() => {
            node_forge.aes.Algorithm('AES', 'FOO');
        }, /unsupported|invalid|unknown/i, 'Unsupported mode should throw');

        done();
    });
});