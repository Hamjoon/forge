let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.not', function(done) {
        // Obtain the result of NOT-ing zero
        const result = node_forge.jsbn.BigInteger.ZERO.not();

        // Verify that the result is a BigInteger instance
        assert(result instanceof node_forge.jsbn.BigInteger, 'Result should be a BigInteger');

        // For zero, NOT should produce -1 (all bits set)
        assert.strictEqual(result.toString(), '-1', 'ZERO.not() should equal -1');

        done();
    });
});