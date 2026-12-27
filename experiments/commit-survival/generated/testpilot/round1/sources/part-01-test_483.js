let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.jsbn.BigInteger.ZERO.dlShiftTo', function (done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Shift left by a positive number of digits
        // Clone ZERO so the target has a properly‑initialised internal representation
        const r = zero.clone();
        zero.dlShiftTo(3, r);
        // The result should still be zero
        assert.strictEqual(r.compareTo(zero), 0, 'ZERO shifted left should remain ZERO');
        // Ensure a new object was written to, not the original ZERO instance
        assert.notStrictEqual(r, zero, 'Result object should be distinct from ZERO');

        // Shift left by zero digits (no‑op)
        const r2 = zero.clone();
        zero.dlShiftTo(0, r2);
        assert.strictEqual(r2.compareTo(zero), 0, 'ZERO shifted by 0 should remain ZERO');

        done();
    });
});