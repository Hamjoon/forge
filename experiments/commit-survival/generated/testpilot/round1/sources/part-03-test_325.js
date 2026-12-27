let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[9].start', function(done) {
        // Grab the 10th entropy pool (index 9)
        const pool = node_forge.random.pools[9];
        // Verify the pool exists
        assert(pool, 'Expected pool at index 9 to exist');

        // Starting the pool should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // Some implementations set a flag or timer when started.
        // If a `started` flag exists, ensure it is true.
        if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
            assert.strictEqual(pool.started, true, 'Pool should be marked as started');
        }

        // Clean up: stop the pool if a stop method is available.
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});