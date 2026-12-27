let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms.AES', function(done) {
        // Create a valid AES algorithm instance with CBC mode
        // The low‑level AES constructor expects a mode object, not a string.
        const alg = new forge.cipher.algorithms.AES(forge.cipher.modes.cbc);

        // Basic sanity checks
        assert.ok(alg, 'Algorithm should be created');
        assert.equal(typeof alg.encrypt, 'function', 'encrypt should be a function');
        assert.equal(typeof alg.decrypt, 'function', 'decrypt should be a function');

        // AES block size is 16 bytes
        assert.equal(alg.blockSize, 16, 'blockSize should be 16 for AES');

        // Requesting an unsupported mode should throw an error
        assert.throws(() => {
            // Passing a string instead of a mode object should cause a failure
            new forge.cipher.algorithms.AES('FOO');
        }, /unsupported|invalid|unknown|mode/i, 'Unsupported mode should throw');

        done();
    });
});