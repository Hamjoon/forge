let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.squareTo', function(done) {
        // Obtain the constant ZERO BigInteger
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // Create a destination BigInteger to receive the result
        const r = new node_forge.jsbn.BigInteger();
        // Square ZERO into r
        zero.squareTo(r);
        // The result should still be zero
        assert.strictEqual(r.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);
        // Verify via string representation as an extra safety check
        assert.strictEqual(r.toString(), '0');
        done();
    });
});