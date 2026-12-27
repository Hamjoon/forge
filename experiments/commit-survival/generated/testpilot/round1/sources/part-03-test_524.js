// test-node-forge-prime.js
const assert = require('assert');
const forge = require('node-forge');   // load the full forge library

describe('test node_forge', function () {
  it('test node-forge.prime.generateProbablePrime', function (done) {
    // increase timeout for slower environments
    this.timeout(5000);

    // generate a 64‑bit probable prime using the default algorithm
    forge.prime.generateProbablePrime(64, { algorithm: 'PRIMEINC' }, function (err, prime) {
      // ensure no error and a prime was returned
      assert.ifError(err);
      assert(prime, 'prime should be defined');

      // the returned value is a forge BigInteger; check its size
      assert(prime.bitLength() >= 64, 'prime should have at least the requested bit length');

      // verify that the generated number is indeed a probable prime
      // NOTE: isProbablePrime lives on the same `forge.prime` namespace
      forge.prime.isProbablePrime(prime, function (err2, isPrime) {
        assert.ifError(err2);
        assert(isPrime, 'generated number should be a probable prime');
        done();
      });
    });
  });
});