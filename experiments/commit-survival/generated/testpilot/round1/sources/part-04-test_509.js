let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.changeBit', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // Helper to compare two BigIntegers for equality
        function assertBigIntEqual(actual, expected, msg) {
            assert.strictEqual(actual.compareTo(expected), 0, msg);
        }

        // Ensure ZERO is really zero before any operation
        const zeroBefore = BigInteger.ZERO;
        assertBigIntEqual(zeroBefore, new BigInteger(0), 'ZERO should be zero initially');

        // Define bitwise operations used by changeBit
        const opSet   = (x, y) => x | y;   // set bit
        const opClear = (x, y) => x & ~y;  // clear bit
        const opFlip  = (x, y) => x ^ y;   // flip bit

        // Test a few positions
        const positions = [0, 1, 5, 10, 31, 63];
        positions.forEach(n => {
            // Expected value is 1 << n
            const expected = BigInteger.ONE.shiftLeft(n);

            // Using set operation (should be identical to expected)
            const setResult = BigInteger.ZERO.changeB})    })
})