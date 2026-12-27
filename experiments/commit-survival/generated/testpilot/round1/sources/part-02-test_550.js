let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.pow', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;
        const ONE = BigInteger.ONE;

        // ZERO.pow(0) should be ONE
        const exp0 = new BigInteger('0');
        const res0 = ZERO.pow(exp0);
        assert(res0.equals(ONE), 'ZERO.pow(0) should equal ONE');

        // ZERO.pow(1) should be ZERO
        const exp1 = new BigInteger('1');
        const res1 = ZERO.pow(exp1);
        assert(res1.equals(ZERO), 'ZERO.pow(1) should equal ZERO');

        // ZERO.pow(5) should be ZERO
        const exp5 = new BigInteger('5');
        const res5 = ZERO.pow(exp5);
        assert(res5.equals(ZERO), 'ZERO.pow(5) should equal ZERO');

        done();
    });
});