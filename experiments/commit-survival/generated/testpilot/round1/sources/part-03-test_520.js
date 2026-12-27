let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.gcd', function(done) {
        const BigInt = node_forge.jsbn.BigInteger;

        // gcd(0, a) should be |a|
        const aPos = new BigInt('12345678901234567890');
        const gcdPos = BigInt.ZERO.gcd(aPos);
        assert(gcdPos.equals(aPos), 'gcd(0, positive) should equal the positive number');

        // gcd(0, -a) should be |a|
        const aNeg = new BigInt('-12345678901234567890');
        const gcdNeg = BigInt.ZERO.gcd(aNeg);
        assert(gcdNeg.equals(aNeg.abs()), 'gcd(0, negative) should equal the absolute value');

        // gcd(0, 0) should be 0
        const zero = new BigInt('0');
        const gcdZero = BigInt.ZERO.gcd(zero);
        assert(gcdZero.equals(BigInt.ZERO), 'gcd(0,0) should be zero');

        done();
    });
});