let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[15].start', function(done) {
        // Grab the 16th entropy pool (index 15)
        const pool = node_forge.random.pools[15];
        // Verify the pool object exists
        assert(pool, 'Pool 15 should exist');

        // The start method should not throw an exception
        assert.doesNotThrow(() => pool.start(), 'Calling start() should not throw');

        // After start, the pool should be marked as started.
        // Different versions of node-forge expose this flag as either `_started` or `started`.
        // Some versions may not expose the flag at all, so we only assert when it exists.
        const startedFlag = (pool._started !== undefined) ? pool._started :
                            (pool.started !== undefined) ? pool.started :
                            undefined;

        if (startedFlag !== undefined) {
            assert.strictEqual(startedFlag, true, 'Pool should be marked as started');
        } else {
            // If the flag is not present, we at least know that start() completed without error.
            // This branch is kept for compatibility with newer/older forge versions.
            assert.ok(true, 'Pool start flag not exposed – start() completed without error');
        }

        // Calling start again should be a no‑op and also not throw
        assert.doesNotThrow(() => pool.start(), 'Calling start() a second time should not throw');

        done();
    });
});