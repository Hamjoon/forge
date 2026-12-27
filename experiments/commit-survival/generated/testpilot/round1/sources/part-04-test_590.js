let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.multiply', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // A set of diverse operands to multiply with ZERO
        const operands = [
            new BigInteger('0'),                     // zero
            new BigInteger('12345678901234567890'), // positive large integer
            new BigInteger('-98765432109876543210') // negative large integer
        ];

        operands.forEach(op => {
            const result = zero.multiply(op);
            // The result of ZERO * any number must be ZERO
            assert.strictEqual(result.compareTo(zero), 0,
                `ZERO.multiply(${op.toString()}) should equal ZERO`);
        });

        done();
    });
});