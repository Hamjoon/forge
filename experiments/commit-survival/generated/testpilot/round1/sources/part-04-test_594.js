let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.isProbablePrime', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // ZERO should not be considered a prime
        assert.strictEqual(BigInteger.ZERO.isProbablePrime(5), false);

        // ONE is also not a prime
        assert.strictEqual(BigInteger.ONE.isProbablePrime(5), false);

        // A known small prime (13) should be reported as prime
        const prime13 = new BigInteger('13');
        assert.strictEqual(prime13.isProbablePrime(5), true);

        // A known composite (15) should be reported as not prime
        const composite15 = new BigInteger('15');
        assert.strictEqual(composite15.isProbablePrime(5), false);

        done();
    });
});