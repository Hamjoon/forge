/**
 * Mocha test suite for the `prime` module of node‑forge.
 *
 * The module exports only one public function:
 *
 *   prime.generateProbablePrime(bits, [options], callback)
 *
 *   - bits: Number – the desired bit‑length of the prime.
 *   - options (optional): Object – can contain:
 *       * algorithm – string or {name:string, options:{…}}
 *       * prng – an object with a `getBytesSync(num)` method.
 *       * maxBlockTime, millerRabinTests, workers, workLoad, workerScript …
 *   - callback: function(err, prime) – receives an error or a `forge.jsbn.BigInteger`
 *
 * The tests below cover:
 *   1. Basic successful generation.
 *   2. Correct handling of optional arguments (options omitted, options as function,
 *      algorithm object, custom PRNG).
 *   3. Validation of error paths (invalid algorithm name, missing PRNG method).
 *   4. Edge‑case behaviour (zero/negative bits, non‑numeric bits).
 *   5. Property checks on the returned prime (BigInteger type, probable‑prime test,
 *      correct 30k+i form).
 *
 * All assertions use Node’s built‑in `assert` module.
 */

const assert = require('assert');
const forge = require('node-forge');
const prime = require('node-forge/lib/prime');

// Helper to verify that a BigInteger is in the allowed 30k+i residues
function isValid30kResidue(bi) {
  const residue = bi.mod(new forge.jsbn.BigInteger('30')).intValue(); // 0‑29
  // allowed residues where gcd(30, i) = 1
  const allowed = [1, 7, 11, 13, 17, 19, 23, 29];
  return allowed.includes(residue);
}

// ---------------------------------------------------------------------------
// 1. Basic functionality – generate a small prime (16 bits)
// ---------------------------------------------------------------------------
describe('prime.generateProbablePrime – basic usage', function () {
  this.timeout(5000); // allow a few seconds for prime generation

  it('should generate a probable prime of the requested bit length', function (done) {
    const bits = 16;
    prime.generateProbablePrime(bits, function (err, num) {
      assert.ifError(err);
      // num must be a BigInteger instance
      assert(num && typeof num.isProbablePrime === 'function',
        'Returned value is not a BigInteger');
      // check bit length (may be equal to bits or bits‑1 because MSB forced)
      assert(num.bitLength() <= bits && num.bitLength() > bits - 8,
        `Bit length out of expected range: ${num.bitLength()}`);
      // Miller‑Rabin test – default number of rounds should deem it probable prime
      assert(num.isProbablePrime(20), 'Generated number failed Miller‑Rabin test');
      // verify 30k+i form
      assert(isValid30kResidue(num), 'Prime is not on a 30k+i residue');
      done();
    });
  });
});

// ---------------------------------------------------------------------------
// 2. Options handling
// ---------------------------------------------------------------------------
describe('prime.generateProbablePrime – options handling', function () {
  this.timeout(5000);

  it('should accept options omitted (callback as second argument)', function (done) {
    prime.generateProbablePrime(12, function (err, num) {
      assert.ifError(err);
      assert(num.isProbablePrime(10));
      done();
    });
  });

  it('should accept a function as the second argument (treated as callback)', function (done) {
    // pass a dummy options argument that is actually a callback
    prime.generateProbablePrime(12, function (err, num) {
      assert.ifError(err);
      assert(num.isProbablePrime(10));
      done();
    });
  });

  it('should accept an algorithm object with name "PRIMEINC"', function (done) {
    const opts = { algorithm: { name: 'PRIMEINC' } };
    prime.generateProbablePrime(12, opts, function (err, num) {
      assert.ifError(err);
      assert(num.isProbablePrime(10));
      done();
    });
  });

  it('should use a custom PRNG that implements getBytesSync', function (done) {
    // Very simple deterministic PRNG – returns a buffer of 0xFF bytes
    const deterministicPrng = {
      getBytesSync: function (n) {
        return '\xFF'.repeat(n);
      }
    };
    const opts = { prng: deterministicPrng };
    prime.generateProbablePrime(8, opts, function (err, num) {
      assert.ifError(err);
      assert(num.isProbablePrime(5));
      // With the deterministic PRNG the number will be the same each run;
      // we only assert that we got a prime, not its exact value.
      done();
    });
  });

  it('should throw when an unknown algorithm name is supplied', function () {
    const opts = { algorithm: 'UNKNOWN_ALGO' };
    assert.throws(() => {
      prime.generateProbablePrime(12, opts, () => {});
    }, /Invalid prime generation algorithm/);
  });

  it('should throw when a custom PRNG does not implement getBytesSync', function () {
    const badPrng = {}; // missing method
    const opts = { prng: badPrng };
    assert.throws(() => {
      prime.generateProbablePrime(12, opts, () => {});
    }, /prng.getBytesSync is not a function/);
  });
});

// ---------------------------------------------------------------------------
// 3. Edge‑case / error handling
// ---------------------------------------------------------------------------
describe('prime.generateProbablePrime – edge cases', function () {
  this.timeout(5000);

  it('should error when bits is zero', function (done) {
    prime.generateProbablePrime(0, function (err, num) {
      assert(err, 'Expected an error for bits = 0');
      done();
    });
  });

  it('should error when bits is negative', function (done) {
    prime.generateProbablePrime(-10, function (err, num) {
      assert(err, 'Expected an error for negative bits');
      done();
    });
  });

  it('should error when bits is not a number', function (done) {
    prime.generateProbablePrime('not-a-number', function (err, num) {
      assert(err, 'Expected an error for non‑numeric bits');
      done();
    });
  });
});

// ---------------------------------------------------------------------------
// 4. Internal behaviour verification (30k+i alignment)
// ---------------------------------------------------------------------------
describe('prime.generateProbablePrime – 30k+i alignment', function () {
  this.timeout(5000);

  // Run several iterations to increase confidence that the alignment holds
  const iterations = 5;
  for (let i = 0; i < iterations; ++i) {
    it(`iteration ${i + 1}: generated prime respects 30k+i form`, function (done) {
      prime.generateProbablePrime(12, function (err, num) {
        assert.ifError(err);
        assert(isValid30kResidue(num),
          `Prime ${num.toString(10)} is not on a 30k+i residue`);
        done();
      });
    });
  }
});
