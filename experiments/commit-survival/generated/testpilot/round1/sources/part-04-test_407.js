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

        // Start the pool – this should create an interval timer
        pool.start();

        // After start(), the internal timer should be a truthy value (the interval ID)
        assert(pool._timer, 'Timer should be set after start()');

        // Clean up: stop the pool to clear the interval and avoid side‑effects
        pool.stop();

        // After stop(), the timer should be cleared (null)
        assert.strictEqual(pool._timer, null, 'Timer should be null after stop()');

        done();
    });
});