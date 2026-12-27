let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.jsbn.BigInteger.ZERO.divRemTo', function (done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Divide ZERO by a non‑zero divisor
        const divisor = new BigInteger('12345678901234567890');
        const q = new BigInteger();               // will be filled by divRemTo
        const r = new BigInteger();               // will be filled by divRemTo
        zero.divRemTo(divisor, q, r);

        // Quotient should be ZERO
        assert.strictEqual(q.compareTo(BigInteger.ZERO), 0, 'quotient should be zero');
        // Remainder should be ZERO
        assert.strictEqual(r.compareTo(BigInteger.ZERO), 0, 'remainder should be zero');

        // Divide ZERO by ZERO – the method should simply return without altering q and r
        const divisorZero = new BigInteger(); // ZERO
        // Initialise q2 and r2 to explicit zero values (new BigInteger() leaves them undefined)
        const q2 = new BigInteger('0');
        const r2 = new BigInteger('0');
        zero.divRemTo(divisorZero, q2, r2);

        assert.strictEqual(q2.compareTo(BigInteger.ZERO), 0, 'quotient remains zero when divisor is zero');
        assert.strictEqual(r2.compareTo(BigInteger.ZERO), 0, 'remainder remains zero when divisor is zero');

        done();
    });
});