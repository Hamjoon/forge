let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.random.pools[20].start', function (done) {
        // Grab the 21st entropy pool (index 20)
        const pool = node_forge.random.pools[20];

        // Verify the pool object exists
        assert(pool, 'Pool at index 20 should exist');

        // Ensure calling start() does not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // After start, the pool should have a timer (internal timeout) set.
        // Different versions of node‑forge may store it on `_timeout`, `timeout`,
        // `_timer` or `timer`. Check all possible names.
        const hasTimeout = pool._timeout || pool.timeout || pool._timer || pool.timer;
        assert.ok(hasTimeout, 'Pool should have a timeout after start');

        // Clean up: stop the pool if a stop method is available to avoid lingering timers.
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});