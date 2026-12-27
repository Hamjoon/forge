let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[10].start', function(done) {
        // Verify that the random pools array exists and has an entry at index 10
        assert.ok(Array.isArray(node_forge.random.pools), 'node_forge.random.pools should be an array');
        assert.ok(node_forge.random.pools[10], 'node_forge.random.pools[10] should exist');

        // Call start on the pool – it should not throw.
        // The start() method returns a hash object (not undefined), so we only verify that it runs without error.
        assert.doesNotThrow(() => {
            node_forge.random.pools[10].start();
        }, 'pool.start() should not throw an error');

        // After starting the pool, we should be able to generate random bytes
        const randomBytes = node_forge.random.getBytesSync(32);
        assert.strictEqual(typeof randomBytes, 'string', 'random bytes should be a string');
        assert.strictEqual(randomBytes.length, 32, 'random bytes length should match the requested size');

        done();
    });
});