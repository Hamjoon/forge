let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[31].update', function(done) {
        // Get the specific entropy pool
        const pool = node_forge.random.pools[31];
        // Basic sanity checks
        assert.ok(pool, 'Pool should exist');
        assert.strictEqual(typeof pool.update, 'function', 'Pool should have an update method');

        // Record entropy before the update (some pools expose an `entropy` property)
        const before = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Perform the update with a known message and encoding
        const msg = 'test-message';
        pool.update(msg, 'utf8');

        // Record entropy after the update
        const after = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Verify that entropy has increased (or at least changed) after the update
        assert.ok(after > before, 'Entropy should increase after calling update');

        done();
    });
});