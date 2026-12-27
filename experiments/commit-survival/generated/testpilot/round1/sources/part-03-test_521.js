let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.gcd', function(done) {
        // Helper to create a BigInteger from a decimal string
        const BI = node_forge.jsbn.BigInteger;
        // Test gcd(0, a) where a is positive
        const a = new BI('12345678901234567890');
        const gcdZeroPos = BI.ZERO.gcd(a);
        assert.strictEqual(gcdZeroPos.toString(), a.toString(), 'gcd(0, positive) should be the positive number');

        // Test gcd(0, a) where a is negative (result should be absolute value)
        const neg = new BI('-98765432109876543210');
        const gcdZeroNeg = BI.ZERO.gcd(neg);
        // The expected result is the absolute value of the negative number
        const expectedAbs = neg.negate(); // make it positive
        assert.strictEqual(gcdZeroNeg.toString(), expectedAbs.toString(), 'gcd(0, negative) should be the absolute value');

        // Test gcd of two positive numbers (48 and 18 => 6)
        const x = new BI('48');
        const y = new BI('18');
        const gcdPos = x.gcd(y);
        assert.strictEqual(gcdPos.toString(), '6', 'gcd(48, 18) should be 6');

        // Test gcd where one number is a multiple of the other (100 and 25 => 25)
        const m1 = new BI('100');
        const m2 = new BI('25');
        const gcdMultiple = m1.gcd(m2);
        assert.strictEqual(gcdMultiple.toString(), '25', 'gcd(100, 25) should be 25');

        // Test gcd of two equal numbers (42 and 42 => 42)
        const eq1 = new BI('42');
        const eq2 = new BI('42');
        const gcdEqual = eq1.gcd(eq2);
        assert.strictEqual(gcdEqual.toString(), '42', 'gcd(42, 42) should be 42');

        done();
    });
});