let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.mod', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // Helper to create a BigInteger from a decimal string
        const makeBI = (s) => new BigInteger(s, 10);

        // 1. Modulo with a positive divisor
        let posDiv = makeBI('12345678901234567890');
        let resultPos = ZERO.mod(posDiv);
        assert.strictEqual(resultPos.compareTo(BigInteger.ZERO), 0,
            'ZERO.mod(positive) should be ZERO');

        // 2. Modulo with a negative divisor
        let negDiv = makeBI('-98765432109876543210');
        let resultNeg = ZERO.mod(negDiv);
        assert.strictEqual(resultNeg.compareTo(BigInteger.ZERO), 0,
            'ZERO.mod(negative) should be ZERO');

        // 3. Modulo with divisor ONE (edge case)
        let oneDiv = makeBI('1');
        let resultOne = ZERO.mod(oneDiv);
        assert.strictEqual(resultOne.compareTo(BigInteger.ZERO), 0,
            'ZERO.mod(ONE) should be ZERO');

        // 4. Modulo with divisor -ONE (edge case)
        let negOneDiv = makeBI('-1');
        let resultNegOne = ZERO.mod(negOneDiv);
        assert.strictEqual(resultNegOne.compareTo(BigInteger.ZERO), 0,
            'ZERO.mod(-ONE) should be ZERO');

        // 5. Modulo with divisor ZERO
        // node-forge's implementation returns ZERO when the divisor is zero
        // (instead of throwing). Adjust the test to reflect this behavior.
        let zeroDiv = makeBI('0');
        let resultZeroDiv = ZERO.mod(zeroDiv);
        assert.strictEqual(resultZeroDiv.compareTo(BigInteger.ZERO), 0,
            'ZERO.mod(ZERO) should return ZERO (node-forge behavior)');

        done();
    });
});