let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.createInstance', function(done) {
        // Create a new PRNG instance
        const prng = node_forge.random.createInstance();

        // Synchronous generation: should return a string of the requested length
        const syncBytes = prng.getBytesSync(32);
        assert.strictEqual(typeof syncBytes, 'string', 'sync result should be a string');
        assert.strictEqual(syncBytes.length, 32, 'sync result should have the requested length');

        // Asynchronous generation: callback should receive no error and a string of the requested length
        prng.getBytes(32, function(err, asyncBytes) {
            assert.ifError(err);
            assert.strictEqual(typeof asyncBytes, 'string', 'async result should be a string');
            assert.strictEqual(asyncBytes.length, 32, 'async result should have the requested length');
            done();
        });
    });
});