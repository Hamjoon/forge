let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[7].start', function(done) {
        // Grab the 8th entropy pool (index 7)
        const pool = node_forge.random.pools[7];
        // Verify the pool object exists
        assert(pool, 'Expected pool at index 7 to exist');

        // The start method should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // After start() the pool should have an internal timer set.
        // The exact property name is an implementation detail; in node‑forge it is `_timer`.
        // We check that this property is truthy.
        assert(pool._timer, 'Pool should have a timer after start()');

        // Clean up: stop the timer if the pool provides a stop method,
        // otherwise clear the timeout manually to avoid side‑effects in other tests.
        if (typeof pool.stop === 'function') {
            pool.stop();
        } else if (pool._timer) {
            clearTimeout(pool._timer);
        }

        done();
    });
});