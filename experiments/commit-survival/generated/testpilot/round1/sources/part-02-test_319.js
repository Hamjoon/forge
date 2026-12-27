let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[2].start', function(done) {
        // Verify the pool exists
        const pool = node_forge.random.pools[2];
        assert(pool, 'Expected a pool at index 2');

        // Calling start should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // The pool should be startable a second time without error
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() a second time should not throw');

        // Clean up: stop the pool if a stop method exists
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});