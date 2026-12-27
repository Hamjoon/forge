let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[22].start', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[22];

        // Ensure the pool exists and has the expected interface
        assert.ok(pool, 'Pool should exist');
        assert.strictEqual(typeof pool.start, 'function', 'Pool should have a start method');
        assert.strictEqual(typeof pool.stop, 'function', 'Pool should have a stop method');

        // The pool should not be running before we start it
        // (node-forge sets a `running` flag on the pool)
        assert.strictEqual(pool.running, false, 'Pool should initially not be running');

        // Start the pool – this should not throw and should set `running` to true
        try {
            pool.start();
        } catch (e) {
            return done(e);
        }

        // Verify that the pool is now marked as running
        assert.strictEqual(pool.running, true, 'Pool should be running after start');

        // Clean up: stop the pool so it doesn't keep background timers alive
        try {
            pool.stop();
        } catch (e) {
            // If stop throws, still fail the test
            return done(e);
        }

        // After stopping, the pool should no longer be running
        assert.strictEqual(pool.running, false, 'Pool should not be running after stop');

        done();
    });
});