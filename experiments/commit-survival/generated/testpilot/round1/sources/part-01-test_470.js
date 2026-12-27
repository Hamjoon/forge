let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.collectInt', function(done) {
        // Verify the function exists
        assert.strictEqual(typeof node_forge.random.collectInt, 'function');

        // Collect some entropy using a positive integer and a bit count
        const result1 = node_forge.random.collectInt(12345, 16);
        assert.strictEqual(result1, undefined, 'collectInt should return undefined');

        // Collect entropy with a negative integer (should still work and not throw)
        assert.doesNotThrow(() => {
            node_forge.random.collectInt(-1, 8);
        }, 'collectInt should handle negative integers without throwing');

        // Collect entropy with zero bits (edge case)
        assert.doesNotThrow(() => {
            node_forge.random.collectInt(0, 0);
        }, 'collectInt should handle zero bits without throwing');

        // Ensure that calling the function multiple times does not affect its return value
        const result2 = node_forge.random.collectInt(987654321, 32);
        assert.strictEqual(result2, undefined, 'collectInt should consistently return undefined');

        done();
    });
});