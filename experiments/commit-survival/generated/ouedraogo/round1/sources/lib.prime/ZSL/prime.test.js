/**
 * Mocha tests for the `node-forge/lib/prime` module.
 *
 * The tests cover:
 *  - generateProbablePrime with default options
 *  - generateProbablePrime when the callback is the second argument
 *  - custom deterministic PRNG support
 *  - overriding the Miller‑Rabin test count via options
 *  - handling of unknown algorithm names
 *  - providing the algorithm option as an object
 *  - verification that the returned prime follows the 30k+i residue rule
 *
 * Only Node's built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const prime = require('node-forge/lib/prime');
const forge = require('node-forge');
const { BigInteger } = forge.jsbn;

// Set of residues that a prime may have modulo 30 according to the algorithm.
const ALLOWED_RESIDUES = new Set([1, 7, 11, 13, 17, 19, 23, 29]);

/**
 * Helper that checks whether a BigInteger is congruent to one of the allowed
 * residues modulo 30.
 *
 * @param {BigInteger} bi
 * @returns {boolean}
 */
function hasValidResidue(bi) {
  const mod30 = bi.mod(new BigInteger('30')).intValue();
  return ALLOWED_RESIDUES.has(mod30);
}

describe('node-forge prime module', function () {
  // Prime generation can take a little time; give the test runner a comfortable margin.
  this.timeout(5000);

  /**
   * Basic test – generate a small (16‑bit) prime and verify its properties.
   */
  it('generateProbablePrime returns a probable prime of correct bit length', function (done) {
    const bits = 16; // small size for speed
    prime.generateProbablePrime(bits, (err, num) => {
      assert.ifError(err);
      assert(num instanceof BigInteger, 'Result should be a BigInteger');

      // The generated number must have at most the requested bit length.
      assert(num.bitLength() <= bits, 'Bit length exceeds requested size');

      // Verify that the number is a probable prime (using a fairly strong MR test count).
      assert(num.isProbablePrime(20), 'Number is not a probable prime');

      // Verify the 30k+i residue rule.
      assert(hasValidResidue(num), 'Prime does not satisfy 30k+i residue rule');

      done();
    });
  });

  /**
   * When the caller omits the `options` argument, the function should treat the
   * second argument as the callback.
   */
  it('callback can be passed as second argument when options are omitted', function (done) {
    const bits = 16;
    prime.generateProbablePrime(bits, function (err, num) {
      assert.ifError(err);
      assert(num.isProbablePrime(10));
      done();
    });
  });

  /**
   * The API allows a custom PRNG that implements `getBytesSync`.  This test
   * supplies a deterministic PRNG that always returns 0xFF bytes, ensuring the
   * code path that copies bytes into the supplied Uint8Array works correctly.
   */
  it('accepts a custom deterministic PRNG', function (done) {
    const bits = 16;
    const deterministicPrng = {
      getBytesSync: function (len) {
        // Return a string of length `len` where each byte is 0xFF.
        return String.fromCharCode(...new Array(len).fill(0xFF));
      }
    };

    prime.generateProbablePrime(bits, { prng: deterministicPrng }, (err, num) => {
      assert.ifError(err);
      assert(num instanceof BigInteger);
      assert(num.isProbablePrime(15), 'Deterministic PRNG produced a non‑prime');
      assert(num.bitLength() <= bits);
      done();
    });
  });

  /**
   * The caller can override the internal Miller‑Rabin test count via the
   * `millerRabinTests` option.  The test verifies that the function still
   * succeeds when this count is set to a very low value.
   */
  it('overrides Miller‑Rabin test count via options', function (done) {
    const bits = 128;
    const options = { millerRabinTests: 1 }; // intentionally low

    prime.generateProbablePrime(bits, options, (err, num) => {
      assert.ifError(err);
      // With only one MR round we still expect a prime; `isProbablePrime(1)` matches the
      // overridden count used during generation.
      assert(num.isProbablePrime(1), 'Prime does not pass the overridden MR test count');
      done();
    });
  });

  /**
   * Supplying an unknown algorithm name must cause the function to throw an
   * error (delivered via the callback).
   */
  it('throws on unknown algorithm name', function (done) {
    const bits = 16;
    prime.generateProbablePrime(bits, { algorithm: 'UNKNOWN' }, (err, num) => {
      assert(err, 'Expected an error for unknown algorithm');
      assert.strictEqual(err.message, 'Invalid prime generation algorithm: UNKNOWN');
      done();
    });
  });

  /**
   * The `algorithm` option may be supplied as an object with a `name` property.
   * This test confirms that the function correctly interprets such an object.
   */
  it('algorithm option can be supplied as an object', function (done) {
    const bits = 16;
    prime.generateProbablePrime(bits, { algorithm: { name: 'PRIMEINC' } }, (err, num) => {
      assert.ifError(err);
      assert(num.isProbablePrime(10));
      done();
    });
  });

  /**
   * Verify that any generated prime respects the set of allowed residues modulo 30.
   */
  it('generated prime respects the 30k+i residue set', function (done) {
    const bits = 20;
    prime.generateProbablePrime(bits, (err, num) => {
      assert.ifError(err);
      const residue = num.mod(new BigInteger('30')).intValue();
      assert(
        ALLOWED_RESIDUES.has(residue),
        `Prime residue ${residue} is not in the allowed set ${[...ALLOWED_RESIDUES].join(', ')}`
      );
      done();
    });
  });
});
