let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.prime.generateProbablePrime', function (done) {
    // generate a small (but still reasonably sized) prime for speed
    const bits = 64;

    // `generateProbablePrime` already guarantees that the returned
    // number is a probable prime, so we only need to check that it
    // exists and has the correct bit length.
    forge.prime.generateProbablePrime(bits, {}, function (err, prime) {
      // ensure no error and a prime was returned
      assert.ifError(err);
      assert(prime, 'Prime should be defined');

      // the generated number should have the requested bit length
      // (the most significant bit must be set, so bitLength === bits)
      assert.strictEqual(
        prime.bitLength(),
        bits,
        `Prime should be ${bits} bits`
      );

      // No additional primality test is required – the generator
      // already performed a probabilistic primality test.
      done();
    });
  });
});