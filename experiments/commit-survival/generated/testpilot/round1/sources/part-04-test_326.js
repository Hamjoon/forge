let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[5].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[5];
        assert(pool, 'Pool 5 should exist');

        // Record the initial entropy (if the property exists)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a known message and explicit encoding
        const msg = 'hello world';
        pool.update(msg, 'utf8');

        // Verify that entropy has increased
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterEntropy > initialEntropy, 'Entropy should increase after update');

        // If the pool keeps a seed array, ensure the new data was added
        if (Array.isArray(pool.seed)) {
            const lastSeed = pool.seed[pool.seed.length - 1];
            // Convert possible binary data to a string for comparison
            const seedString = typeof lastSeed === 'string'
                ? lastSeed
                : Buffer.from(lastSeed, 'binary').toString('utf8');
            assert(seedString.includes(msg), 'The seed should contain the updated message');
        }

        done();
    });
});