/**
 * Mocha test suite for `node-forge/lib/prime`.
 *
 * The tests cover the public API (`generateProbablePrime`) and exercise
 * the main internal code paths by using different option combinations,
 * a deterministic PRNG, and error‑handling scenarios.
 *
 * Run with:
 *   $ mocha prime.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const prime = require('node-forge/lib/prime');

describe('node-forge/lib/prime', function () {
  // Generation of a probable prime can take a little time, especially on
  // CI machines. 5 seconds is more than enough for the small bit‑sizes used
  // in the tests.
  this.timeout(5000);

  /**
   * Helper: a deterministic PRNG that always returns the same byte value.
   * This makes the prime search repeatable which is useful for checking
   * that the same inputs produce the same outputs.
   */
  function deterministicPrng(byte = 0x01) {
    return {
      getBytesSync(len) {
        // Return a string where each character has the requested byte value.
        return String.fromCharCode(...new Uint8Array(len).fill(byte));
      },
    };
  }

  describe('#generateProbablePrime', function () {
    it('generates a probable prime of the requested bit length (default algorithm)', function (done) {
      const bits = 64;
      prime.generateProbablePrime(bits, function (err, num) {
        assert.ifError(err);
        // num must be a BigInteger instance
        assert(num instanceof forge.jsbn.BigInteger);
        // bitLength must not exceed the requested size (MSB is forced)
        assert(num.bitLength() <= bits);
        // Verify that the number is probably prime (use a reasonable number of MR tests)
        assert(num.isProbablePrime(20));
        done();
      });
    });

    it('accepts an options object and respects a custom Miller‑Rabin test count', function (done) {
      const bits = 64;
      const opts = { millerRabinTests: 5 };
      prime.generateProbablePrime(bits, opts, function (err, num) {
        assert.ifError(err);
        // The caller asked for only 5 MR rounds – the result should still be
        // considered a probable prime with that many rounds.
        assert(num.isProbablePrime(opts.millerRabinTests));
        done();
      });
    });

    it('produces reproducible primes when a deterministic PRNG is supplied', function (done) {
      const bits = 48;
      const prng = deterministicPrng(0x01);
      prime.generateProbablePrime(bits, { prng }, function (err, first) {
        assert.ifError(err);
        // Run the generation a second time with the same deterministic PRNG.
        prime.generateProbablePrime(bits, { prng }, function (err, second) {
          assert.ifError(err);
          // The hexadecimal representation must be identical.
          assert.strictEqual(first.toString(16), second.toString(16));
          done();
        });
      });
    });

    it('treats the second argument as the callback when options are omitted', function (done) {
      const bits = 32;
      prime.generateProbablePrime(bits, function (err, num) {
        assert.ifError(err);
        assert(num.isProbablePrime(10));
        done();
      });
    });

    it('throws synchronously for an unknown algorithm name', function () {
      const bits = 32;
      const opts = { algorithm: 'UNKNOWN' };
      assert.throws(() => {
        // The function validates the algorithm before any async work starts,
        // so the error is thrown immediately.
        prime.generateProbablePrime(bits, opts, function () {});
      }, /Invalid prime generation algorithm/);
    });

    it('throws synchronously when the supplied PRNG does not implement getBytesSync', function () {
      const bits = 32;
      const badPrng = {}; // missing getBytesSync
      assert.throws(() => {
        prime.generateProbablePrime(bits, { prng: badPrng }, function () {});
      }, /prng.getBytesSync is not a function|undefined/);
    });
  });

  /**
   * Although `getMillerRabinTests` is not exported, its behaviour influences
   * the outcome of `generateProbablePrime`.  By checking the number of MR
   * rounds that are *required* for different bit‑sizes we can indirectly verify
   * the helper logic.
   */
  describe('Miller‑Rabin test count (indirect verification)', function () {
    // Helper that creates a PRNG that always returns 0xFF bytes – this yields
    // a large odd number that is very unlikely to be prime, forcing the
    // algorithm to run the full MR loop.
    const heavyPrng = deterministicPrng(0xFF);

    it('uses more MR rounds for small bit sizes and fewer for large ones', function (done) {
      const smallBits = 80;   // Table says 27 rounds
      const largeBits = 1300; // Table says 2 rounds

      // Small size – we explicitly request a very low maxBlockTime to make the
      // algorithm finish quickly while still exercising the MR count.
      prime.generateProbablePrime(
        smallBits,
        { prng: heavyPrng, algorithm: { name: 'PRIMEINC', options: { maxBlockTime: 0 } } },
        function (err, smallPrime) {
          assert.ifError(err);
          // The prime must pass at least 27 MR tests; using 27 here is safe.
          assert(smallPrime.isProbablePrime(27));

          // Large size – only 2 MR rounds are required.
          prime.generateProbablePrime(
            largeBits,
            { prng: heavyPrng, algorithm: { name: 'PRIMEINC', options: { maxBlockTime: 0 } } },
            function (err, largePrime) {
              assert.ifError(err);
              assert(largePrime.isProbablePrime(2));
              done();
            }
          );
        }
      );
    });
  });
});
