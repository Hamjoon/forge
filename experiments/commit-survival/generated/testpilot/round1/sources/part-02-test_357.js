let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[10].start', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[10];
        assert(pool, 'Pool 10 should exist');

        // start() should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // Calling start() a second time should also be safe
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() twice should not throw');

        // Clean up: stop the pool if a stop method exists
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});