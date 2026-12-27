let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.addTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // A set of positive, zero and negative values to exercise the addTo implementation
        const testValues = [
            "0",
            "1",
            "-1",
            "123456789012345678901234567890",
            "-123456789012345678901234567890"
        ];

        testValues.forEach(val => {
            // a is the operand we add to ZERO
            const a = new BigInteger(val);
            // r will receive the result of ZERO.addTo(a, r)
            const r = new BigInteger(null);

            // Perform the operation
            ZERO.addTo(a, r);

            // r should be equal to a (value and sign)
            assert.strictEqual(r.compareTo(a), 0, `ZERO.addTo failed for ${val}: compareTo`);
            // The string representations should match exactly
            assert.strictEqual(r.toString(), a.toString(), `ZERO.addTo failed for ${val}: toString`);
            // r must be a distinct object from a
            assert.notStrictEqual(r, a, `ZERO.addTo returned the same instance for ${val}`);
        });

        done();
    });
});