**  
/**
 * Mocha test suite for the `prime` module of `node-forge`.
 *
 * The tests cover:
 *  - basic prime generation (default algorithm)
 *  - handling of the `options` argument when it is omitted or supplied as a callback
 *  - validation of the algorithm name
 *  - propagation of the `millerRabinTests` option to the underlying
 *    `BigInteger.isProbablePrime` call
 *  - use of a custom PRNG
 *  - support for the algorithm option being an object
 *  - graceful fallback when the `workers` option is supplied in a Node environment
 *
 * All assertions use Node's built‑in `assert` module.
 * No external test helpers are required.
 */

const assert = require('assert');
const forge = require('node-forge');               // provides BigInteger, random, etc.
const prime = require('node-forge/lib/prime');     // the module under test

// ---------------------------------------------------------------------
// Helper: temporarily replace `BigInteger.prototype.isProbablePrime`
// ---------------------------------------------------------------------
function stubIsProbablePrime(fn) {
  const orig = forge.jsbn.BigInteger.prototype.isProbablePrime;
  forge.jsbn.BigInteger.prototype.isProbablePrime = fn;
  return () => {
    forge.jsbn.BigInteger.prototype.isProbablePrime = orig;
  };
}

// ---------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------
describe('node-forge/lib/prime', function () {

  // -----------------------------------------------------------------
  // 1. Default generation – should return a prime of the requested bit‑size
  // -----------------------------------------------------------------
  it('generates a probable prime of the requested bit length (default algorithm)', function (done) {
    // Force every candidate to be accepted as prime.
    const restore = stubIsProbablePrime(function () { return true; });

    prime.generateProbablePrime(64, function (err, num) {
      restore();                     // restore original method
      assert.ifError(err);
      // `num` should be a BigInteger instance
      assert(num instanceof forge.jsbn.BigInteger, 'Result is not a BigInteger');
      // The generated number must have exactly the requested bit length
      assert.strictEqual(num.bitLength(), 64, 'Bit length does not match request');
      done();
    });
  });

  // -----------------------------------------------------------------
  // 2. `options` may be omitted – the callback can be supplied as the 2nd argument
  // -----------------------------------------------------------------
  it('accepts a callback as the second argument when options are omitted', function (done) {
    const restore = stubIsProbablePrime(() => true);

    // Note: the second argument is the callback, not an options object
    prime.generateProbablePrime(32, function (err, num) {
      restore();
      assert.ifError(err);
      assert(num instanceof forge.jsbn.BigInteger);
      assert.strictEqual(num.bitLength(), 32);
      done();
    });
  });

  // -----------------------------------------------------------------
  // 3. Invalid algorithm name should throw synchronously
  // -----------------------------------------------------------------
  it('throws when an unknown algorithm name is supplied', function () {
    assert.throws(
      () => {
        // The error is thrown before any asynchronous work starts
        prime.generateProbablePrime(32, { algorithm: 'UNKNOWN' }, () => {});
      },
      /Invalid prime generation algorithm/
    );
  });

  // -----------------------------------------------------------------
  // 4. The `millerRabinTests` option must be passed to `isProbablePrime`
  // -----------------------------------------------------------------
  it('passes the `millerRabinTests` option to the Miller‑Rabin routine', function (done) {
    let receivedTests = null;

    const restore = stubIsProbablePrime(function (tests) {
      receivedTests = tests;   // capture the argument
      return true;             // accept the first candidate
    });

    prime.generateProbablePrime(128, { millerRabinTests: 9 }, function (err, num) {
      restore();
      assert.ifError(err);
      assert.strictEqual(receivedTests, 9, 'millerRabinTests value was not forwarded');
      done();
    });
  });

  // -----------------------------------------------------------------
  // 5. A custom PRNG (with `getBytesSync`) can be supplied
  // -----------------------------------------------------------------
  it('uses a custom PRNG when provided', function (done) {
    // Deterministic PRNG that always returns the byte 0x01
    const deterministicPrng = {
      getBytesSync: (len) => '\x01'.repeat(len)
    };

    const restore = stubIsProbablePrime(() => true);

    prime.generateProbablePrime(48, { prng: deterministicPrng }, function (err, num) {
      restore();
      assert.ifError(err);
      assert(num instanceof forge.jsbn.BigInteger);
      // The exact numeric value is not important for the test; we only
      // verify that the function completes without error using the custom PRNG.
      done();
    });
  });

  // -----------------------------------------------------------------
  // 6. The algorithm option can be supplied as an object with a `name` field
  // -----------------------------------------------------------------
  it('accepts an algorithm object with a `name` property', function (done) {
    const restore = stubIsProbablePrime(() => true);

    prime.generateProbablePrime(40, { algorithm: { name: 'PRIMEINC' } }, function (err, num) {
      restore();
      assert.ifError(err);
      assert(num instanceof forge.jsbn.BigInteger);
      assert.strictEqual(num.bitLength(), 40);
      done();
    });
  });

  // -----------------------------------------------------------------
  // 7. Supplying a `workers` option in a Node environment (no Web Workers)
  //    should fall back to the non‑worker implementation without throwing.
  // -----------------------------------------------------------------
  it('falls back to the non‑worker path when `workers` option is given in Node', function (done) {
    const restore = stubIsProbablePrime(() => true);

    prime.generateProbablePrime(24, { workers: 2 }, function (err, num) {
      restore();
      assert.ifError(err);
      assert(num instanceof forge.jsbn.BigInteger);
      assert.strictEqual(num.bitLength(), 24);
      done();
    });
  });

});
**​
