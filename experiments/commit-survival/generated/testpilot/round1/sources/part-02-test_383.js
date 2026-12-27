let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[14].start', function(done) {
        // Grab the 15th entropy pool (index 14)
        const pool = node_forge.random.pools[14];

        // Verify the pool exists
        assert.ok(pool, 'Pool 14 should exist');

        // Verify that the pool has a start method
        assert.strictEqual(
            typeof pool.start,
            'function',
            'Pool.start should be a function'
        );

        // Call start – it should not throw
        pool.start();

        // Some versions of node‑forge set an internal timer, others do not.
        // If a timer is present, clean it up so the test process can exit cleanly.
        const timer = pool._timer || pool.timer;
        if (timer) {
            // Node.js timer object
            if (typeof timer === 'object' && typeof timer.unref === 'function') {
                clearInterval(timer);
            }
            // Some environments store the timer ID as a number
            else if (typeof timer === 'number') {
                clearInterval(timer);
            }
        }

        // If the pool provides a stop method, call it as well
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});