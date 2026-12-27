let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[13].start', function(done) {
        // Verify that the pool exists
        const pool = node_forge.random.pools[13];
        assert.ok(pool, 'Pool 13 should exist');

        // Call start() – it should not throw and may return the pool itself
        const ret = pool.start();

        // If start() returns a value, it should be the same pool object
        if (ret !== undefined) {
            assert.strictEqual(ret, pool, 'start() should return the pool itself');
        }

        // Clean up: stop the pool to clear any timers it may have started,
        // but only if a stop method is actually present.
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});