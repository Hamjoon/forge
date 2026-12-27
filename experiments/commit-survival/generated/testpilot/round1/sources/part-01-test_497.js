let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.negate', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;
        const neg = zero.negate();

        // The returned object should be a new instance, not the original ZERO
        assert.notStrictEqual(neg, zero);

        // Its numeric value should still be zero
        assert.strictEqual(neg.toString(), '0');

        // compareTo should report equality (0)
        assert.strictEqual(neg.compareTo(zero), 0);

        done();
    });
});