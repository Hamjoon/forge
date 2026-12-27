let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[29].start', function(done) {
        // Grab the 30th entropy pool (index 29)
        const pool = node_forge.random.pools[29];
        // Verify the pool object exists
        assert.ok(pool, 'Pool at index 29 should exist');

        // Ensure calling start() does not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() on the pool should not throw');

        // After start(), the pool should indicate it is active.
        // Different versions of node-forge expose this state via different properties.
        // We check for a known flag (`started`) or the presence of a collector/timer.
        const isStarted = 
            (typeof pool.started === 'boolean' && pool.started) ||
            (typeof pool.collector === 'function') ||
            (typeof pool.timer === 'object' && pool.timer !== null);

        assert.ok(isStarted, 'Pool should be marked as started after start()');

        done();
    });
});