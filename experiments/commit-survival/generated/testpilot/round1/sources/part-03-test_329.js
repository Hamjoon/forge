let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[9].start', function(done) {
        const pool = node_forge.random.pools[9];
        // Verify the pool exists
        assert(pool, 'Pool 9 should exist');

        // Ensure the pool is not already started
        if (pool._timer) {
            // If it is, stop it first to have a clean state
            pool.stop && pool.stop();
        }
        assert(!pool._timer, 'Timer should be undefined before start');

        // Start the pool
        pool.start();

        // The timer may be set asynchronously, so give the event loop a chance
        // to create the timer before we assert its existence.
        setTimeout(() => {
            // After start, a timer should be set (implementation detail)
            assert(pool._timer, 'Timer should be set after start');

            // Clean up: stop the pool
            pool.stop && pool.stop();

            // After stop, the timer should be cleared
            assert(!pool._timer, 'Timer should be cleared after stop');

            done();
        }, 0);
    });
});