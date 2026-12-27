let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[25].update', function(done) {
        // Grab the 26th entropy pool (index 25)
        const pool = node_forge.random.pools[25];
        assert(pool, 'Pool 25 should exist');

        // Record initial entropy (if undefined, treat as 0)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a UTF‑8 string
        pool.update('hello world', 'utf8');

        // Verify that entropy increased
        const afterUtf8Entropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterUtf8Entropy > initialEntropy, 'Entropy should increase after UTF‑8 update');

        // Record entropy before a raw binary update
        const beforeRawEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with raw binary data
        pool.update('\x00\xff', 'raw');

        // Verify that entropy increased again
        const afterRawEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterRawEntropy > beforeRawEntropy, 'Entropy should increase after raw update');

        done();
    });
});