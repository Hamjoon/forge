let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[15].start', function(done) {
        // Retrieve the 16th entropy pool (index 15)
        const pool = node_forge.random.pools[15];
        // Verify the pool exists
        assert.ok(pool, 'Pool at index 15 should exist');

        // Ensure calling start() does not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // If the pool exposes a "started" flag, verify it is set to true
        if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
            assert.strictEqual(pool.started, true, 'Pool should be marked as started');
        }

        // Clean up: stop the pool if a stop method is available
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});