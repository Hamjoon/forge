let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.shiftLeft', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        // Test a variety of shift amounts, including negative values.
        const shiftValues = [0, 1, 5, 10, -1, -5];
        shiftValues.forEach(n => {
            const shifted = BigInteger.ZERO.shiftLeft(n);
            // The result should still represent zero.
            assert.strictEqual(shifted.compareTo(BigInteger.ZERO), 0,
                `ZERO.shiftLeft(${n}) should be zero`);
            // The returned object should be a new instance, not the original ZERO.
            assert.notStrictEqual(shifted, BigInteger.ZERO,
                `ZERO.shiftLeft(${n}) should return a new instance`);
        });
        done();
    });
});