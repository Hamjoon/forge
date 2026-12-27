let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.andNot', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        // Create a non‑zero BigInteger
        const a = new BigInteger("12345678901234567890");
        // Perform the AND NOT operation with ZERO
        const result = BigInteger.ZERO.andNot(a);
        // The result should be zero
        assert.strictEqual(result.compareTo(BigInteger.ZERO), 0);
        // Ensure a new instance is returned (not the same reference)
        assert.notStrictEqual(result, BigInteger.ZERO);
        done();
    });
});