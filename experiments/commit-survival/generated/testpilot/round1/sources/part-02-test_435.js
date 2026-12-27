let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[26].start', function(done) {
        // Grab the pool at index 26
        const pool = node_forge.random.pools[26];
        // Verify the pool exists
        assert(pool, 'Pool 26 should exist');

        // Start the pool
        pool.start();

        // After start, the pool should have an internal timer set.
        // The timer is stored in a private property `_timer`.
        assert(pool._timer, 'Pool should have a timer after start');

        // Clean up: stop the pool to clear the interval and avoid side‑effects.
        pool.stop();

        done();
    });
});