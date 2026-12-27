let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.pow', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;
        const one = BigInteger.ONE;

        // 0^0 should be defined as 1 by the library
        const expZero = new BigInteger('0');
        const resultZeroExp = zero.pow(expZero);
        assert.strictEqual(resultZeroExp.compareTo(one), 0, 'ZERO.pow(0) should equal ONE');

        // 0^5 should be 0
        const expFive = new BigInteger('5');
        const resultFiveExp = zero.pow(expFive);
        assert.strictEqual(resultFiveExp.compareTo(zero), 0, 'ZERO.pow(5) should equal ZERO');

        done();
    });
});