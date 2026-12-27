let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[2].update', function(done) {
        // Create a fresh random instance – this gives us direct access to the pools
        const rng = forge.random.createInstance();

        // Get the third entropy pool (index 2)
        const pool = rng.pools[2];
        assert(pool, 'Entropy pool at index 2 should exist');

        // Record entropy before the update (default to 0 if undefined)
        const before = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Perform an update with a known string and explicit encoding
        pool.update('hello world', 'utf8');

        // Record entropy after the update
        const after = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // The entropy count should have increased
        assert(after > before,
            `Entropy should increase after update (before: ${before}, after: ${after})`);

        // Verify that a second update further increases entropy
        const secondBefore = after;
        pool.update('another test string', 'utf8');
        const secondAfter = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(secondAfter > secondBefore,
            `Entropy should increase after second update (before: ${secondBefore}, after: ${secondAfter})`);

        done();
    });
});