let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.rShiftTo', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;
        // Create a fresh BigInteger to receive the result and initialise it to zero
        const r = new node_forge.jsbn.BigInteger();
        r.fromInt(0);                     // <-- ensure r starts as a proper zero value

        // Verify that r is initially zero
        assert.strictEqual(r.compareTo(ZERO), 0, 'Result object should start as zero');

        // Test a variety of shift amounts
        const shiftValues = [0, 1, 5, 27, 28, 29, 56, 100, 255];
        shiftValues.forEach(n => {
            // Reset r to a non‑zero value to ensure the method overwrites it
            r.fromInt(12345);
            // Perform the right shift on ZERO
            ZERO.rShiftTo(n, r);
            // After shifting zero, the result must still be zero
            assert.strictEqual(r.compareTo(ZERO), 0, `ZERO.rShiftTo(${n}) should produce zero`);
            // Ensure the result object is not the same reference as ZERO
            assert.notStrictEqual(r, ZERO, 'Result object should be a distinct instance');
        });

        done();
    });
});