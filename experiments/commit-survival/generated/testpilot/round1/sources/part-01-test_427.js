let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[24].update', function(done) {
        // Grab the 24th entropy pool
        const pool = node_forge.random.pools[24];
        assert(pool, 'Pool 24 should exist');

        // Record initial entropy (if the property exists)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a UTF‑8 string
        pool.update('hello world', 'utf8');

        // Verify that entropy increased
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterEntropy > initialEntropy, 'Entropy should increase after UTF‑8 update');

        // Update the pool with raw binary data (no encoding argument)
        const binaryData = node_forge.util.createBuffer('abcd', 'utf8').bytes();
        const beforeBinaryEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        pool.update(binaryData);
        const afterBinaryEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterBinaryEntropy > beforeBinaryEntropy, 'Entropy should increase after binary update');

        done();
    });
});