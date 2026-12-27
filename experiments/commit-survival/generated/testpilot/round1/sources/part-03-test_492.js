let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.min', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;
        const positive = new BigInteger('12345');
        const negative = new BigInteger('-12345');

        // ZERO.min(positive) should return ZERO
        const resultPos = zero.min(positive);
        assert.strictEqual(resultPos.compareTo(zero), 0, 'ZERO.min(positive) should return ZERO');

        // ZERO.min(negative) should return the negative number
        const resultNeg = zero.min(negative);
        assert.strictEqual(resultNeg.compareTo(negative), 0, 'ZERO.min(negative) should return the negative number');

        done();
    });
});