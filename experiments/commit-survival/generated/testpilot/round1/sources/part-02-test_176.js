let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.aes.Algorithm.prototype.initialize', function(done) {
        // Create a 128‑bit key and IV using forge's random API
        const key = node_forge.random.getBytesSync(16);
        const iv  = node_forge.random.getBytesSync(16);

        // Instantiate the low‑level AES algorithm object
        const alg = new node_forge.aes.Algorithm();

        // Initialise the algorithm with the key, iv and mode
        alg.initialize({
            key: key,
            iv: iv,
            mode: 'CBC'   // Cipher Block Chaining mode
        });

        // Verify that the internal state was set correctly
        assert.strictEqual(alg._key, key, 'Key should be stored on the algorithm instance');
        assert.strictEqual(alg._iv, iv, 'IV should be stored on the algorithm instance');
        assert.strictEqual(alg._mode, 'CBC', 'Mode should be stored on the algorithm instance');

        // Ensure that the algorithm reports it is ready for encryption/decryption
        // (the internal flag `_initialized` is set to true after initialize)
        assert.ok(alg._initialized, 'Algorithm should be marked as initialized');

        done();
    });
});