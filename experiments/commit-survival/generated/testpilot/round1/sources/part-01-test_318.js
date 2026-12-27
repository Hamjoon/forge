let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[3].start', function(done) {
        const pool = node_forge.random.pools[3];

        // Ensure a clean state: stop the pool if it was already running
        if (typeof pool.stop === 'function') {
            try { pool.stop(); } catch (_) {}
        }

        // Before start, the internal timer should be falsy (undefined or null)
        assert.ok(!pool._timer, 'Timer should be falsy before start');

        // Start the pool – this should create an internal interval timer
        pool.start();

        // Give the event loop a chance to create the timer
        setImmediate(() => {
            // After start, the internal timer should be truthy (an object)
            assert.ok(pool._timer, 'Timer should be set after start');

            // Clean up: stop the pool to clear the interval
            if (typeof pool.stop === 'function') {
                pool.stop();
            }

            // After stop, the timer should be cleared (falsy)
            assert.ok(!pool._timer, 'Timer should be cleared after stop');

            done();
        });
    });
});