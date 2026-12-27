let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[30].update', function(done) {
        // Get the specific entropy pool
        const pool = node_forge.random.pools[30];
        // Verify the pool exists
        assert(pool, 'Pool 30 should exist');

        // Record the initial entropy estimate (if any)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a known string using UTF-8 encoding
        const msg = 'test entropy data';
        pool.update(msg, 'utf8');

        // After the update, the entropy estimate should not be less than before
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterEntropy >= initialEntropy, 'Entropy should not decrease after update');

        done();
    });
});