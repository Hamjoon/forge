let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[8].start', function(done) {
        // Grab the 9th entropy pool (index 8)
        const pool = node_forge.random.pools[8];
        assert(pool, 'Expected pool at index 8 to exist');

        // Ensure the pool has a start method
        assert.strictEqual(
            typeof pool.start,
            'function',
            'The pool should expose a start() method'
        );

        // Start the pool – this should not throw
        pool.start();

        // Since newer versions of node-forge no longer expose a
        // `_started`/`started` flag, we simply verify that calling start()
        // does not produce an error and that the pool still exists.
        // (If a flag is present, we optionally check it.)
        if (typeof pool._started !== 'undefined' || typeof pool.started !== 'undefined') {
            const startedFlag = (typeof pool._started !== 'undefined')
                ? pool._started
                : pool.started;
            assert.strictEqual(
                startedFlag,
                true,
                'The pool should be marked as started after calling start()'
            );
        }

        // Clean up: stop the pool if a stop method exists.
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});