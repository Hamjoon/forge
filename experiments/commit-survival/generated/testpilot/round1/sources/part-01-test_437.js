let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[27].start', function(done) {
        // Retrieve the specific entropy pool
        const pool = node_forge.random.pools[27];
        // Verify the pool exists
        assert(pool, 'Pool 27 should exist');

        // Call start() and capture the return value
        const result = pool.start();

        // start() should return the pool itself
        assert.strictEqual(result, pool, 'start() should return the pool instance');

        // The pool should now be marked as started (internal flag)
        // This checks the internal state without relying on external resources
        assert.strictEqual(pool._started, true, 'Pool should be marked as started after start()');

        // Clean up: stop the pool if a stop method is available to avoid side‑effects
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});