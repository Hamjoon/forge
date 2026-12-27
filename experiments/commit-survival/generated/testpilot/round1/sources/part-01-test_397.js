let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[19].start', function(done) {
        // Grab the 20th entropy pool (index 19)
        const pool = node_forge.random.pools[19];
        // Verify the pool object exists
        assert(pool, 'Expected pool at index 19 to exist');

        // Invoke start – it should not throw
        pool.start();

        // The pool should now be marked as started.
        // Different versions of node-forge expose the flag under different names.
        const startedFlag = (typeof pool._started !== 'undefined')
            ? pool._started
            : pool.started;

        assert.strictEqual(startedFlag, true, 'Pool should be marked as started');

        // Clean up: stop the pool if a stop method is available to avoid lingering timers.
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});