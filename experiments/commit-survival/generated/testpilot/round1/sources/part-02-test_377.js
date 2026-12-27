let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[14].start', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[14];
        assert(pool, 'Pool 14 should exist');

        // Calling start should not throw an error
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start should not throw');

        // After start, the pool should have an internal timer set
        // (node-forge uses a private `_timer` property for this)
        assert(pool._timer, 'Pool should have a _timer after start');

        // Clean up the timer so the test process can exit cleanly
        clearTimeout(pool._timer);
        pool._timer = null;

        done();
    });
});