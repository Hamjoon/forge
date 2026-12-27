let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.divide', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Divide ZERO by a positive number
        const positive = new BigInteger('12345678901234567890');
        const resultPos = zero.divide(positive);
        assert(resultPos.equals(zero), 'ZERO divided by a positive number should be ZERO');

        // Divide ZERO by a negative number
        const negative = new BigInteger('-98765432109876543210');
        const resultNeg = zero.divide(negative);
        assert(resultNeg.equals(zero), 'ZERO divided by a negative number should be ZERO');

        // Divide ZERO by ZERO – node-forge returns ZERO rather than throwing
        const zeroDivisor = BigInteger.ZERO;
        const resultZeroDiv = zero.divide(zeroDivisor);
        assert(resultZeroDiv.equals(zero), 'ZERO divided by ZERO should be ZERO');

        done();
    });
});