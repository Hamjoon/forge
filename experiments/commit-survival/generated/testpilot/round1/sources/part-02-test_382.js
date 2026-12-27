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
        assert.strictEqual(typeof pool.start, 'function', 'Pool.start should be a function');

        // Call start – it should not throw and should set up an internal timer
        pool.start();

        // The internal timer may be stored under different property names
        const timer = pool._timer || pool.timer;
        assert.ok(timer, 'A timer should be set after calling start()');

        // Clean up: stop the timer so the test process can exit cleanly
        if (typeof timer === 'object' && typeof timer.unref === 'function') {
            // Node.js timer object
            clearInterval(timer);
        } else if (typeof timer === 'number') {
            // Some environments store the timer ID as a number
            clearInterval(timer);
        }

        // If the pool provides a stop method, call it as well
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});