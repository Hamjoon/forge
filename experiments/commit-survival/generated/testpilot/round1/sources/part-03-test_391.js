let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[21].start', function(done) {
        // Get the pool at index 21
        const pool = node_forge.random.pools[21];

        // Verify the pool exists
        assert(pool, 'Pool 21 should exist');

        // Before starting, there should be no active timer
        assert(!pool.timer, 'Timer should be falsy before start');

        // Start the pool
        pool.start();

        // Give the event loop a chance to create the interval timer.
        // In some environments the timer may be set asynchronously,
        // so we check it on the next tick.
        setTimeout(() => {
            // After starting, a timer should be set
            assert(pool.timer, 'Timer should be truthy after start');

            // Clean up: stop the pool to clear the interval
            pool.stop();

            // After stopping, the timer should be cleared
            assert(!pool.timer, 'Timer should be falsy after stop');

            done();
        }, 0);
    });
});