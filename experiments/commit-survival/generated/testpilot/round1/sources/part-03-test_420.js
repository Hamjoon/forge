let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.random.pools[26].update', function (done) {
        // Get the specific entropy pool
        const pool = node_forge.random.pools[26];

        // Record the entropy count before the update (default to 0 if missing)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Perform an update with a known string (utf8 is the default encoding)
        pool.update('forge-test-message');

        // Record the entropy count after the update
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Verify that the pool now has a numeric entropy value
        assert.strictEqual(
            typeof afterEntropy,
            'number',
            'Pool entropy should be a number after update'
        );

        // The entropy count should have increased (or be > 0 if it was initially undefined)
        assert(
            afterEntropy > initialEntropy,
            'Entropy should increase after update'
        );

        done();
    });
});