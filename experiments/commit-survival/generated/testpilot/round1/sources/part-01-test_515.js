let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.and', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;
        const one = new BigInteger('1');
        const neg = new BigInteger('-123456789');
        const large = new BigInteger('9876543210123456789');

        // ZERO AND any number should be ZERO
        assert(zero.and(one).equals(zero), 'ZERO.and(ONE) should be ZERO');
        assert(zero.and(neg).equals(zero), 'ZERO.and(negative) should be ZERO');
        assert(zero.and(large).equals(zero), 'ZERO.and(large) should be ZERO');
        assert(zero.and(zero).equals(zero), 'ZERO.and(ZERO) should be ZERO');

        done();
    });
});