let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[5].update', function(done) {
        // Grab the 6th entropy pool (index 5)
        const pool = node_forge.random.pools[5];

        // Record the initial entropy count (default to 0 if undefined)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Add some entropy using a UTF‑8 string
        pool.update('hello world', 'utf8');

        // Verify that the entropy count increased
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterEntropy > initialEntropy, 'Entropy should increase after update');

        // Ensure the method returns undefined (i.e., no unexpected return value)
        const result = pool.update('more entropy', 'utf8');
        assert.strictEqual(result, undefined, 'update should not return a value');

        done();
    });
});