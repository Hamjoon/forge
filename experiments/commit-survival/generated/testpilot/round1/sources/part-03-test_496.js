let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.shiftRight', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Helper to test a shift amount
        function checkShift(n) {
            const shifted = zero.shiftRight(n);
            // The result should still be zero
            assert(shifted.equals(zero), `ZERO.shiftRight(${n}) should be zero`);
            // It should be a different object (new instance)
            assert.notStrictEqual(shifted, zero, `ZERO.shiftRight(${n}) should return a new instance`);
        }

        // Test various shift amounts, including negative (left shift) and zero
        [0, 1, 5, 10, -1, -5, -10].forEach(checkShift);

        done();
    });
});