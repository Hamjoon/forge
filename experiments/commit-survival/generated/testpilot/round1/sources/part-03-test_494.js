let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.xor', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // A set of representative values (including zero, positive, negative and large numbers)
        const testValues = [
            new BigInteger('0', 10),
            new BigInteger('1', 10),
            new BigInteger('-1', 10),
            new BigInteger('1234567890abcdef', 16),
            new BigInteger('-fedcba0987654321', 16)
        ];

        // XOR with ZERO should return the original value unchanged
        testValues.forEach(val => {
            const result = BigInteger.ZERO.xor(val);
            // compareTo returns 0 when the two BigIntegers are equal
            assert.strictEqual(result.compareTo(val), 0,
                `ZERO xor ${val.toString(16)} should equal the original value`);
        });

        done();
    });
});