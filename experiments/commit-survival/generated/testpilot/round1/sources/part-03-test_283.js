let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.plugin.increment', function(done) {
        // Prepare a seed array
        let seed = [10, 20, 30, 40];
        // Keep a copy of the original values for later comparison
        let original = seed.slice();

        // Call the increment function
        let result = node_forge.random.plugin.increment(seed);

        // The function should return the same array instance
        assert.strictEqual(result, seed, 'increment should return the same seed array');

        // The fourth element (index 3) should be incremented by 1
        assert.strictEqual(seed[3], original[3] + 1, 'seed[3] should be incremented by 1');

        // All other elements should remain unchanged
        assert.deepStrictEqual(seed.slice(0, 3), original.slice(0, 3), 'other seed elements should remain unchanged');

        done();
    });
});