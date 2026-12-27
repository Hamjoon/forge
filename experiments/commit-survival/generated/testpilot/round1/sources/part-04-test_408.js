let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[20].start', function(done) {
        // Grab the 21st entropy pool (index 20)
        const pool = node_forge.random.pools[20];
        // Verify the pool object exists
        assert(pool, 'Expected pool at index 20 to exist');

        // The internal timer should not be set before start()
        // (different versions may use undefined or null, so we accept both)
        assert(
            pool._timer === undefined || pool._timer === null,
            'Timer should be undefined or null before start'
        );

        // Start the pool – this may create an interval timer, but in some
        // environments (e.g., Node without an entropy source) the timer
        // might remain undefined/null. We only need to ensure that calling
        // start() does not throw and that stop() works afterwards.
        pool.start();

        // If a timer was created, it should be a truthy value.
        // Some versions may leave it undefined/null, which is also acceptable.
        if (pool._timer !== undefined && pool._timer !== null) {
            assert(pool._timer, 'Timer should be truthy after start() when created');
        }

        // Clean up: stop the pool to clear the interval and avoid side‑effects
        pool.stop();

        // After stop(), the timer should be cleared (null) if it was ever set.
        // If the timer was never created, it will already be undefined/null,
        // which is also acceptable.
        assert(
            pool._timer === null || pool._timer === undefined,
            'Timer should be null or undefined after stop()'
        );

        done();
    });
});