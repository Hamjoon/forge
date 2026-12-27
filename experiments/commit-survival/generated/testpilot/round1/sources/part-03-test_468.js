let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.lShiftTo', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // Test a variety of shift amounts
        const shiftValues = [0, 1, 5, 30, 31, 32, 33, 64, 100, 1234];
        shiftValues.forEach(n => {
            // Create a fresh result BigInteger (clone of ZERO to get a proper instance)
            const r = ZERO.clone();

            // Perform the left shift
            ZERO.lShiftTo(n, r);

            // r should still represent zero
            assert.strictEqual(r.compareTo(ZERO), 0, `Shift by ${n} should result in zero`);
            // r should be a different object than the constant ZERO
            assert.notStrictEqual(r, ZERO, `Result object for shift ${n} should not be the same instance as ZERO`);
        });

        done();
    });
});