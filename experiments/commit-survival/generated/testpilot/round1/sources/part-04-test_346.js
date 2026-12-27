let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[8].start', function(done) {
        // Grab the 9th entropy pool (index 8)
        const pool = node_forge.random.pools[8];
        assert(pool, 'Expected pool at index 8 to exist');

        // Start the pool – this should not throw
        pool.start();

        // Verify that the pool reports being started.
        // Different versions of node-forge expose the flag as either
        // `_started` or `started`. Check both.
        const startedFlag = (typeof pool._started !== 'undefined')
            ? pool._started
            : pool.started;

        assert.strictEqual(
            startedFlag,
            true,
            'The pool should be marked as started after calling start()'
        );

        // Clean up: stop the pool if a stop method exists.
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});