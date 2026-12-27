let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[23].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[23];
        // Verify the pool exists and has the expected shape
        assert(pool, 'Pool 23 should exist');
        assert(typeof pool.update === 'function', 'Pool should have an update method');
        // Record the entropy before the update (default to 0 if undefined)
        const beforeEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        // Perform an update with a known message and encoding
        const msg = 'test entropy data';
        pool.update(msg, 'utf8');
        // Record the entropy after the update
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        // The entropy value should have increased (or at least not decreased)
        assert(afterEntropy >= beforeEntropy, 'Entropy should not decrease after update');
        done();
    });
});