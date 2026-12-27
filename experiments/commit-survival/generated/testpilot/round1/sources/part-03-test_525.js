let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  // give the test a bit more time – generating a prime can be slow on CI
  this.timeout(10000);

  it('test node-forge.prime.generateProbablePrime', function(done) {
    const bits = 64; // small enough to be fast, large enough to be meaningful

    // Use the default algorithm (PRIMEINC) and verify the result
    node_forge.prime.generateProbablePrime(bits, function(err, num) {
      // No error should be returned
      assert.ifError(err);

      // A result should be provided
      assert.ok(num, 'Prime number should be defined');

      // The result should be a forge BigInteger with the expected bit length
      const bitLength = num.bitLength();
      // bitLength can be bits or bits‑1 (since the most‑significant bit may be 0)
      assert.ok(
        bitLength >= bits - 1 && bitLength <= bits,
        `Bit length ${bitLength} should be within [${bits - 1}, ${bits}]`
      );

      // Verify that the number is probably prime (certainty 10 is sufficient for test)
      assert.ok(
        num.isProbablePrime(10),
        'Generated number should be a probable prime'
      );

      // Also test that passing an explicit options object works (algorithm name string)
      const options = { algorithm: 'PRIMEINC' };
      node_forge.prime.generateProbablePrime(bits, options, function(err2, num2) {
        assert.ifError(err2);
        assert.ok(num2);
        assert.ok(num2.isProbablePrime(10));
        done();
      });
    });
  });
});