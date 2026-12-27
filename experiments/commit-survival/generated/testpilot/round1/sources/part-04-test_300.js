let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[0].start', function(done) {
        // Grab the first random pool
        const pool = node_forge.random.pools[0];
        assert(pool, 'Random pool should exist');

        // Ensure the pool is not already running (some implementations expose a flag)
        // This is just a sanity check; the test will still pass if the flag is undefined.
        const wasRunning = pool.running || pool._running || !!pool._timer;
        assert(!wasRunning, 'Pool should not be running before start');

        // Start the pool
        pool.start();

        // Give the start routine a tick to set its internal state
        setImmediate(() => {
            // After start, the pool should indicate it is running.
            // Different versions expose this in different ways, so we check a few possibilities.
            const isRunning = pool.running || pool._running || !!pool._timer;
            assert(isRunning, 'Pool should be running after start');

            // Clean up: stop the pool if a stop method exists
            if (typeof pool.stop === 'function') {
                pool.stop();
            }
            done();
        });
    });
});