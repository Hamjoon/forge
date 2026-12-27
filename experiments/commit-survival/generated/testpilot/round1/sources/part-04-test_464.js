let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.generate', function(done) {
        // generate first random byte string
        node_forge.random.generate(16, function(err1, bytes1) {
            assert.ifError(err1);
            // ensure we got a string of the requested length
            assert.strictEqual(typeof bytes1, 'string');
            assert.strictEqual(bytes1.length, 16);

            // generate a second random byte string
            node_forge.random.generate(16, function(err2, bytes2) {
                assert.ifError(err2);
                assert.strictEqual(typeof bytes2, 'string');
                assert.strictEqual(bytes2.length, 16);

                // the two results should not be identical (very high probability)
                assert.notStrictEqual(bytes1, bytes2, 'Two consecutive random outputs should differ');

                done();
            });
        });
    });
});