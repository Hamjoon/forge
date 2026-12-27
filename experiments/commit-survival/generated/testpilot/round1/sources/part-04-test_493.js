let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.divRemTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // 1. Divide ZERO by a positive divisor
        const divisor = new BigInteger('12345678901234567890');
        const q1 = new BigInteger(); // will hold quotient
        const r1 = new BigInteger(); // will hold remainder
        BigInteger.ZERO.divRemTo(divisor, q1, r1);
        assert(q1.equals(BigInteger.ZERO), 'Quotient should be zero');
        assert(r1.equals(BigInteger.ZERO), 'Remainder should be zero');

        // 2. Divide ZERO by a negative divisor
        const negDivisor = new BigInteger('-987654321');
        const q2 = new BigInteger();
        const r2 = new BigInteger();
        BigInteger.ZERO.divRemTo(negDivisor, q2, r2);
        assert(q2.equals(BigInteger.ZERO), 'Quotient should be zero even with negative divisor');
        assert(r2.equals(BigInteger.ZERO), 'Remainder should be zero even with negative divisor');

        // 3. Divide ZERO by zero (should be a no‑op, leaving q and r unchanged)
        const zeroDivisor = new BigInteger(); // zero
        const q3 = new BigInteger('5'); // arbitrary non‑zero start value
        const r3 = new BigInteger('7'); // arbitrary non‑zero start value
        BigInteger.ZERO.divRemTo(zeroDivisor, q3, r3);
        assert(q3.equals(new BigInteger('5')), 'Quotient should remain unchanged when divisor is zero');
        assert(r3.equals(new BigInteger('7')), 'Remainder should remain unchanged when divisor is zero');

        done();
    });
});