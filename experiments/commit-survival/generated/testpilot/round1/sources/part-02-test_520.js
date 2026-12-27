let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.or', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Positive operand
        const a = new BigInteger('12345678901234567890');
        const result = zero.or(a);
        assert.ok(result.equals(a), 'ZERO.or should return the operand for positive numbers');

        // Zero operand
        const resultZero = zero.or(zero);
        assert.ok(resultZero.equals(zero), 'ZERO.or ZERO should be ZERO');

        // Negative operand
        const neg = new BigInteger('-987654321');
        const resultNeg = zero.or(neg);
        assert.ok(resultNeg.equals(neg), 'ZERO.or should return the operand for negative numbers');

        done();
    });
});