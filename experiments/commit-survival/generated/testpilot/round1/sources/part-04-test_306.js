let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[1].update', function(done) {
        // Grab the second entropy pool
        const pool = node_forge.random.pools[1];
        // Verify the pool exists
        assert(pool, 'The entropy pool should exist');

        // Record entropy before the update (some pools expose an `entropy` field)
        const beforeEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Call update with a known string and encoding
        const result = pool.update('test-message', 'utf8');

        // The update method should return the pool itself (for chaining)
        assert.strictEqual(result, pool, 'update should return the pool instance');

        // Record entropy after the update
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Ensure that entropy has increased (or at least changed)
        assert(
            afterEntropy > beforeEntropy,
            `Entropy should increase after update (before: ${beforeEntropy}, after: ${afterEntropy})`
        );

        done();
    });
});