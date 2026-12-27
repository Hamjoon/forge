let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.max', function(done) {
        const BigInt = node_forge.jsbn.BigInteger;
        const zero = BigInt.ZERO;

        // Positive number
        const pos = new BigInt('12345678901234567890');
        const maxPos = zero.max(pos);
        assert.ok(maxPos instanceof BigInt, 'Result should be a BigInteger');
        assert.strictEqual(maxPos.compareTo(pos), 0, 'ZERO.max(positive) should return the positive value');

        // Negative number
        const neg = new BigInt('-12345678901234567890');
        const maxNeg = zero.max(neg);
        assert.ok(maxNeg instanceof BigInt, 'Result should be a BigInteger');
        assert.strictEqual(maxNeg.compareTo(zero), 0, 'ZERO.max(negative) should return ZERO');

        // Zero itself
        const maxZero = zero.max(zero);
        assert.ok(maxZero instanceof BigInt, 'Result should be a BigInteger');
        assert.strictEqual(maxZero.compareTo(zero), 0, 'ZERO.max(ZERO) should return ZERO');

        done();
    });
});