let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.getBytes', function(done) {
        const count = 16;

        // First async call
        node_forge.random.getBytes(count, function(bytes) {
            // Verify we got a string of the requested length
            assert.strictEqual(typeof bytes, 'string');
            assert.strictEqual(bytes.length, count);

            // Second async call to ensure randomness (very low chance of collision)
            node_forge.random.getBytes(count, function(bytes2) {
                assert.strictEqual(typeof bytes2, 'string');
                assert.strictEqual(bytes2.length, count);
                // The two results should not be identical
                assert.notStrictEqual(bytes, bytes2);
                done();
            });
        });
    });
});