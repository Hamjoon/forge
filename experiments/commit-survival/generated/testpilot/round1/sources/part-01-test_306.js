let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[0].update', function(done) {
        // Grab the first entropy pool
        const pool = node_forge.random.pools[0];

        // Ensure the pool has an entropy property that is a number
        assert.strictEqual(typeof pool.entropy, 'number',
            'pool.entropy should be a number before update');

        // Record entropy before the update
        const before = pool.entropy;

        // Perform an update with a known string and explicit encoding
        const result1 = pool.update('hello world', 'utf8');

        // The update method should return the pool itself (as per node-forge implementation)
        assert.strictEqual(result1, pool,
            'update should return the pool instance');

        // Record entropy after the update
        const after = pool.entropy;

        // The entropy count should be a number and (normally) increase,
        // but it may be capped at the maximum allowed value.
        // Therefore we only assert that it is still a number and
        // that it is not less than the previous value.
        assert.strictEqual(typeof after, 'number',
            'pool.entropy should still be a number after update');
        assert(after >= before,
            'entropy should not decrease after update');

        // Perform another update and verify the return value again
        const result2 = pool.update('more entropy', 'utf8');
        assert.strictEqual(result2, pool,
            'update should consistently return the pool instance');

        done();
    });
});