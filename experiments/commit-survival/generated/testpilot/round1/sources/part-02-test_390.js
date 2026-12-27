let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[15].update', function(done) {
        // Grab the 16th entropy pool (index 15)
        const pool = node_forge.random.pools[15];
        // Ensure the pool exists
        assert(pool, 'Pool 15 should exist');

        // Record the initial entropy value (default to 0 if undefined)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a UTF‑8 string
        pool.update('some random data for entropy', 'utf8');

        // Verify that entropy increased
        const afterUtf8Entropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterUtf8Entropy > initialEntropy, 'Entropy should increase after UTF‑8 update');

        // Update the pool with a binary string
        const beforeBinaryEntropy = afterUtf8Entropy;
        pool.update('01010101', 'binary');

        // Verify that entropy increased again
        const afterBinaryEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterBinaryEntropy > beforeBinaryEntropy, 'Entropy should increase after binary update');

        done();
    });
});