let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[22].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[22];
        // The pool should exist
        assert(pool, 'Entropy pool 22 should be defined');

        // Determine a baseline metric (entropy count or seed length)
        let before;
        if (typeof pool.entropy === 'number') {
            before = pool.entropy;
        } else if (pool.seed && typeof pool.seed.length === 'function') {
            before = pool.seed.length();
        } else {
            // Fallback – if the pool has no observable state, just ensure update runs without error
            before = null;
        }

        // Perform the update with a known message and encoding
        const msg = 'unit-test-message';
        pool.update(msg, 'utf8');

        // Determine the metric after the update
        let after;
        if (typeof pool.entropy === 'number') {
            after = pool.entropy;
        } else if (pool.seed && typeof pool.seed.length === 'function') {
            after = pool.seed.length();
        } else {
            after = null;
        }

        // If we could measure a metric, it should have increased
        if (before !== null && after !== null) {
            assert(after > before, 'The pool state should increase after update');
        }

        done();
    });
});