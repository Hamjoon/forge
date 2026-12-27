let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.remainder', function(done) {
        // Helper to create a BigInteger from a number or string
        const BI = node_forge.jsbn.BigInteger;

        // Test remainder of ZERO with a positive integer
        let pos = new BI('12345678901234567890');
        let remPos = BI.ZERO.remainder(pos);
        assert(remPos instanceof BI, 'Result should be a BigInteger');
        assert(remPos.equals(BI.ZERO), 'ZERO % positive should be ZERO');

        // Test remainder of ZERO with a negative integer
        let neg = new BI('-98765432109876543210');
        let remNeg = BI.ZERO.remainder(neg);
        assert(remNeg instanceof BI, 'Result should be a BigInteger');
        assert(remNeg.equals(BI.ZERO), 'ZERO % negative should be ZERO');

        // Test that dividing ZERO by ZERO returns ZERO (node-forge does not throw)
        let zero = BI.ZERO;
        let remZeroZero = zero.remainder(zero);
        assert(remZeroZero instanceof BI, 'Result should be a BigInteger');
        assert(remZeroZero.equals(BI.ZERO), 'ZERO % ZERO should be ZERO (no exception thrown)');

        done();
    });
});