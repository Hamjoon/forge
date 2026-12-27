let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[3].start', function(done) {
        // Grab the fourth entropy pool (index 3)
        const pool = node_forge.random.pools[3];
        // The pool should exist
        assert.ok(pool, 'Pool at index 3 should be defined');

        // Call start – it should not throw and should schedule a timeout internally
        pool.start();

        // Give the event loop a moment to create the internal timeout
        setTimeout(() => {
            // node-forge stores the timer on a private `_timeout` property
            const hasTimeout = !!pool._timeout;
            assert.ok(hasTimeout, 'Pool should have an internal timeout after start()');

            // Clean up: stop the pool if a stop method exists to avoid side‑effects
            if (typeof pool.stop === 'function') {
                pool.stop();
            }
            done();
        }, 20);
    });
});