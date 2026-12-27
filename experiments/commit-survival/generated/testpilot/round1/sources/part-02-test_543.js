let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.add', function(done) {
        // Create a BigInteger with a known value
        const a = new node_forge.jsbn.BigInteger('123456789012345678901234567890');
        // Add it to ZERO
        const result = node_forge.jsbn.BigInteger.ZERO.add(a);
        // The result should be equal to the original value
        assert.strictEqual(result.compareTo(a), 0, 'ZERO.add(a) should equal a');
        // Ensure the result is a distinct object (not the same reference as ZERO)
        assert.notStrictEqual(result, node_forge.jsbn.BigInteger.ZERO, 'Result should not be the ZERO instance');
        done();
    });
});