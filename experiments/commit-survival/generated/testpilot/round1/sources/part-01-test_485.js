let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.subTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // Helper to compare result with expected decimal string
        function expectSubToZero(aStr) {
            const a = new BigInteger(aStr);
            const r = new BigInteger(); // empty result
            BigInteger.ZERO.subTo(a, r);
            // Expected result is the negation of a
            const expected = (a.signum() < 0) ? a.abs().toString() : '-' + a.toString();
            assert.strictEqual(r.toString(), expected, `ZERO - (${aStr}) should be ${expected}`);
        }

        // Positive number
        expectSubToZero('123456789012345678901234567890');

        // Negative number
        expectSubToZero('-98765432109876543210987654321');

        // Zero
        expectSubToZero('0');

        // Small positive number
        expectSubToZero('42');

        // Small negative number
        expectSubToZero('-42');

        // Very large number (more than one word in internal representation)
        const largeNum = '12345678901234567890123456789012345678901234567890';
        expectSubToZero(largeNum);

        done();
    });
});