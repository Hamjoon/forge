let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.not', function(done) {
        // Obtain the result of NOT operation on ZERO
        const result = node_forge.jsbn.BigInteger.ZERO.not();

        // Verify that the result is a BigInteger instance
        assert.ok(result instanceof node_forge.jsbn.BigInteger, 'Result should be a BigInteger');

        // The NOT of zero should be -1 in two's complement representation
        assert.strictEqual(result.toString(), '-1', 'ZERO.not() should equal -1');

        // Ensure the original ZERO constant is unchanged
        assert.strictEqual(node_forge.jsbn.BigInteger.ZERO.toString(), '0', 'ZERO should remain unchanged');

        done();
    });
});