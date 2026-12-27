let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[6].start', function(done) {
        // Grab the 7th pool (index 6)
        const pool = node_forge.random.pools[6];

        // Verify that the pool object and its start method exist
        assert.ok(pool, 'Pool should exist');
        assert.strictEqual(typeof pool.start, 'function', 'Pool should have a start method');

        // Calling start should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // After start, the pool should indicate it is running.
        // The internal flag used by node-forge is `running`.
        // If the implementation changes, adjust the property name accordingly.
        assert.ok(pool.running, 'Pool should be marked as running after start');

        // Clean up: stop the pool so it doesn't keep background timers running
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});