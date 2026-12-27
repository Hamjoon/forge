let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[23].start', function(done) {
        // Grab the 24th entropy pool (index 23)
        const pool = node_forge.random.pools[23];
        // Ensure the pool object exists and has the expected methods
        assert.ok(pool, 'Pool should exist');
        assert.equal(typeof pool.start, 'function', 'Pool should have a start method');
        assert.equal(typeof pool.stop, 'function', 'Pool should have a stop method');

        // Call start and verify internal state changes
        pool.start();

        // The pool should now be marked as started and have a timer handle
        assert.strictEqual(pool._started, true, 'Pool should be marked as started');
        assert.ok(pool._timer, 'Pool should have a timer after start');

        // Clean up: stop the pool to clear the interval and reset state
        pool.stop();

        // After stopping, the pool should no longer be marked as started and timer cleared
        assert.strictEqual(pool._started, false, 'Pool should be marked as stopped');
        assert.strictEqual(pool._timer, null, 'Pool timer should be cleared after stop');

        done();
    });
});