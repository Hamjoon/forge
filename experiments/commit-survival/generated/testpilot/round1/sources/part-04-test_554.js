let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.andNot', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Test with a positive integer
        const a1 = new BigInteger('1234567890');
        const result1 = zero.andNot(a1);
        assert(result1.equals(BigInteger.ZERO), 'ZERO.andNot(positive) should be ZERO');

        // Test with zero
        const a2 = new BigInteger('0');
        const result2 = zero.andNot(a2);
        assert(result2.equals(BigInteger.ZERO), 'ZERO.andNot(0) should be ZERO');

        // Test with a large hexadecimal integer
        const a3 = new BigInteger('FFFFFFFFFFFFFFFF', 16);
        const result3 = zero.andNot(a3);
        assert(result3.equals(BigInteger.ZERO), 'ZERO.andNot(large) should be ZERO');

        done();
    });
});