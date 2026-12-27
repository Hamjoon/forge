let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[14].update', function(done) {
        // Get the 15th entropy pool (index 14)
        const pool = node_forge.random.pools[14];
        assert.ok(pool, 'Pool 14 should exist');

        // Record the entropy before the update (default to 0 if undefined)
        const before = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Message to feed into the pool
        const msg = 'abcd';
        // Update the pool with a known encoding
        pool.update(msg, 'utf8');

        // Record the entropy after the update
        const after = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Verify that entropy actually increased (exact amount may vary by implementation)
        assert.ok(
            after > before,
            `Entropy should increase (was ${before}, now ${after})`
        );

        done();
    });
});