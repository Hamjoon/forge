let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.max', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;
        const positive = new BigInteger('12345678901234567890');
        const negative = new BigInteger('-12345678901234567890');

        // ZERO.max(positive) should return the positive number
        const resultPos = zero.max(positive);
        assert.strictEqual(resultPos.compareTo(positive), 0, 'ZERO.max(positive) should return the positive number');

        // ZERO.max(negative) should return ZERO
        const resultNeg = zero.max(negative);
        assert.strictEqual(resultNeg.compareTo(zero), 0, 'ZERO.max(negative) should return ZERO');

        // ZERO.max(ZERO) should return ZERO
        const resultZero = zero.max(zero);
        assert.strictEqual(resultZero.compareTo(zero), 0, 'ZERO.max(ZERO) should return ZERO');

        done();
    });
});