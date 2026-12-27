let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[5].update', function(done) {
        // Grab the 6th entropy pool (index 5)
        const pool = node_forge.random.pools[5];

        // Add some entropy using a UTF‑8 string
        const result1 = pool.update('hello world', 'utf8');

        // Ensure the method returns undefined (i.e., no unexpected return value)
        assert.strictEqual(result1, undefined, 'update should not return a value');

        // Call update again to verify it still behaves the same way
        const result2 = pool.update('more entropy', 'utf8');
        assert.strictEqual(result2, undefined, 'update should not return a value');

        done();
    });
});