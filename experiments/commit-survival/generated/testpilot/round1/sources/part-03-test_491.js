let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.min', function(done) {
        // Obtain the ZERO constant and create test BigIntegers
        const ZERO = node_forge.jsbn.BigInteger.ZERO;
        const positive = new node_forge.jsbn.BigInteger('5');
        const negative = new node_forge.jsbn.BigInteger('-3');

        // ZERO.min(positive) should return ZERO
        const minWithPositive = ZERO.min(positive);
        assert(minWithPositive instanceof node_forge.jsbn.BigInteger, 'Result should be a BigInteger');
        assert.strictEqual(minWithPositive.compareTo(ZERO), 0, 'ZERO.min(positive) should be ZERO');

        // ZERO.min(negative) should return the negative value (the smaller one)
        const minWithNegative = ZERO.min(negative);
        assert(minWithNegative instanceof node_forge.jsbn.BigInteger, 'Result should be a BigInteger');
        assert.strictEqual(minWithNegative.compareTo(negative), 0, 'ZERO.min(negative) should be the negative value');

        done();
    });
});