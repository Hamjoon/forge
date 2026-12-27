let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[28].start', function(done) {
        const pool = node_forge.random.pools[28];

        // pool should exist
        assert(pool, 'Pool 28 should exist');

        // Clean any previous timer to make the test deterministic
        if (pool._timer) {
            clearTimeout(pool._timer);
            pool._timer = null;
        }

        // Call start – it should not throw
        pool.start();

        // node-forge schedules the timer asynchronously, so we need to wait a tick
        // before checking that the internal timer has been created.
        setImmediate(() => {
            // After start, the internal timer should be defined (a Timeout object)
            assert(pool._timer, 'Calling start() should set a timer on the pool');

            // Clean up the timer so the test process can exit cleanly
            clearTimeout(pool._timer);
            pool._timer = null;

            done();
        });
    });
});