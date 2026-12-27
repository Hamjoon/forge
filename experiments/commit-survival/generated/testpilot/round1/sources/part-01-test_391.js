let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[19].start', function(done) {
        // Grab the pool at index 19
        const pool = node_forge.random.pools[19];
        // Verify the pool exists
        assert(pool, 'Pool 19 should exist');

        // Start the pool – this should set up an internal timer
        pool.start();

        // The timer is stored internally; depending on the version it may be
        // called `_timer` or `timer`.  Verify that a timer object now exists.
        const timer = pool._timer || pool.timer;
        assert(timer, 'Pool should have a timer after start');

        // Clean up: stop the pool (if a stop method exists) or clear the timer
        if (typeof pool.stop === 'function') {
            pool.stop();
        } else if (timer && typeof timer.unref === 'function') {
            clearTimeout(timer);
        }

        done();
    });
});