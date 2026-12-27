let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[28].start', function(done) {
        // Retrieve the specific entropy pool
        const pool = node_forge.random.pools[28];
        // Ensure the pool exists
        assert.ok(pool, 'Pool 28 should exist');

        // The pool should not be running before start (if the property exists)
        if (typeof pool._running !== 'undefined') {
            assert.strictEqual(pool._running, false, 'Pool should not be running initially');
        }

        // Call start() – it should not throw and should set the running flag
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // Verify that the pool is now marked as running (if the flag is present)
        if (typeof pool._running !== 'undefined') {
            assert.strictEqual(pool._running, true, 'Pool should be running after start()');
        }

        // Calling start() again should be idempotent and not change the state
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() a second time should not throw');

        // Final check – still running
        if (typeof pool._running !== 'undefined') {
            assert.strictEqual(pool._running, true, 'Pool should remain running after second start()');
        }

        done();
    });
});