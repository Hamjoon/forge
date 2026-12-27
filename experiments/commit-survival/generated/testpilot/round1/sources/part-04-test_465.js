let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.generate', function(done) {
        // Asynchronous generation: request 16 random bytes
        node_forge.random.generate(16, function(err, asyncBytes) {
            // No error should be returned
            assert.ifError(err);
            // The result should be a string of the requested length
            assert.strictEqual(typeof asyncBytes, 'string');
            assert.strictEqual(asyncBytes.length, 16);

            // Synchronous generation: request 8 random bytes
            const syncBytes = node_forge.random.generate(8);
            // The result should be a string of the requested length
            assert.strictEqual(typeof syncBytes, 'string');
            assert.strictEqual(syncBytes.length, 8);

            // Edge case: request zero bytes asynchronously
            node_forge.random.generate(0, function(errZero, zeroBytes) {
                assert.ifError(errZero);
                assert.strictEqual(zeroBytes, '');

                // Edge case: request zero bytes synchronously
                const zeroSync = node_forge.random.generate(0);
                assert.strictEqual(zeroSync, '');

                done();
            });
        });
    });
});