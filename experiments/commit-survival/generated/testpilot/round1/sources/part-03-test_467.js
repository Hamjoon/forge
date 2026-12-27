let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.lShiftTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Shift zero by a positive number of bits
        const r = new BigInteger();
        zero.lShiftTo(5, r);
        assert(r.equals(zero), 'Shifting ZERO by 5 bits should still be ZERO');

        // Shift zero by zero bits (should also be zero)
        const r2 = new BigInteger();
        zero.lShiftTo(0, r2);
        assert(r2.equals(zero), 'Shifting ZERO by 0 bits should still be ZERO');

        // Ensure the result is a distinct object, not the original ZERO reference
        assert.notStrictEqual(r, zero, 'Result object should not be the same reference as ZERO');
        assert.notStrictEqual(r2, zero, 'Result object should not be the same reference as ZERO');

        done();
    });
});