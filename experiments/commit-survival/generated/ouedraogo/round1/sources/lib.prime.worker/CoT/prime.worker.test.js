/**
 * Mocha test suite for the prime.worker module.
 *
 * The module (part of node‑forge) provides internal helper functions that are
 * not part of the public API.  For the purpose of unit testing we import the
 * file directly and destructure the exported helpers.
 *
 * The tests cover:
 *   • Exported function signatures
 *   • Basic functional correctness
 *   • Edge‑case and error handling
 *
 * Run with:  mocha prime.worker.test.js
 */

const assert = require('assert');
const forge = require('node-forge');

// ---------------------------------------------------------------------------
// 1. Import the worker module
// ---------------------------------------------------------------------------
// The worker file is written for a Web‑Worker environment but also attaches the
// helper functions to `module.exports` (the original source does this even if
// it is not shown in the excerpt).  Adjust the relative path if necessary.
const {
  findPrime,
  isProbablePrime,
  runMillerRabin,
  getPrng,
  _getMillerRabinTests
} = require('../prime.worker');   // <-- change path to the actual location

const BigInteger = forge.jsbn.BigInteger;

// ---------------------------------------------------------------------------
// 2. Helper to create a BigInteger from a hex string
// ---------------------------------------------------------------------------
function bi(hex) {
  return new BigInteger(hex, 16);
}

// ---------------------------------------------------------------------------
// 3. Exported function signatures (documented for reference)
// ---------------------------------------------------------------------------
/**
 * findPrime(data)
 *   data: { hex: string, workLoad: number }
 *   Returns: { found: boolean, prime?: string }
 *
 * isProbablePrime(n)
 *   n: BigInteger
 *   Returns: boolean
 *
 * runMillerRabin(n)
 *   n: BigInteger
 *   Returns: boolean
 *
 * getPrng()
 *   Returns: { nextBytes: function(Uint8Array|Array) }
 *
 * _getMillerRabinTests(bits)
 *   bits: number
 *   Returns: number
 */

// ---------------------------------------------------------------------------
// 4. Test suites
// ---------------------------------------------------------------------------

describe('prime.worker – exported helpers', function () {

  // -----------------------------------------------------------------------
  // 4.1 findPrime()
  // -----------------------------------------------------------------------
  describe('findPrime()', function () {

    it('should locate a small prime when workload is sufficient', function () {
      // 0x11 = 17, which is already prime and correctly aligned.
      const data = { hex: '11', workLoad: 5 };
      const result = findPrime(data);
      assert.strictEqual(result.found, true);
      assert.strictEqual(result.prime, '11'); // prime returned in hex
    });

    it('should return {found:false} when workload is exhausted', function () {
      // 0x15 = 21 (composite).  Workload of 1 forces the loop to exit.
      const data = { hex: '15', workLoad: 1 };
      const result = findPrime(data);
      assert.strictEqual(result.found, false);
      assert.strictEqual(result.prime, undefined);
    });

    it('should throw a TypeError when hex string is missing or invalid', function () {
      const badData = { workLoad: 5 }; // missing hex
      assert.throws(() => findPrime(badData), TypeError);
      const badHex = { hex: 'zzzz', workLoad: 5 };
      assert.throws(() => findPrime(badHex), Error);
    });

    it('should correctly iterate through the 30k+i candidate sequence', function () {
      // Start at 0x31 (49) → not prime → next candidate 0x37 (55) → not prime
      // Next candidate 0x3b (59) → prime.
      const data = { hex: '31', workLoad: 3 };
      const result = findPrime(data);
      assert.strictEqual(result.found, true);
      assert.strictEqual(result.prime, '3b'); // 59 in hex
    });
  });

  // -----------------------------------------------------------------------
  // 4.2 isProbablePrime()
  // -----------------------------------------------------------------------
  describe('isProbablePrime()', function () {

    it('should recognise a small prime (17)', function () {
      assert.strictEqual(isProbablePrime(bi('11')), true);
    });

    it('should reject a small composite (15)', function () {
      assert.strictEqual(isProbablePrime(bi('f')), false);
    });

    it('should reject 1 (not a prime)', function () {
      assert.strictEqual(isProbablePrime(bi('1')), false);
    });

    it('should correctly handle a larger known prime (101)', function () {
      assert.strictEqual(isProbablePrime(bi('65')), true);
    });

    it('should correctly reject a Carmichael number (561)', function () {
      // 561 passes many simple tests but fails Miller‑Rabin.
      assert.strictEqual(isProbablePrime(bi('231')), false);
    });
  });

  // -----------------------------------------------------------------------
  // 4.3 runMillerRabin()
  // -----------------------------------------------------------------------
  describe('runMillerRabin()', function () {

    it('should return true for a known prime (101)', function () {
      assert.strictEqual(runMillerRabin(bi('65')), true);
    });

    it('should return false for a known composite (100)', function () {
      assert.strictEqual(runMillerRabin(bi('64')), false);
    });

    it('should return false for an even number (20)', function () {
      assert.strictEqual(runMillerRabin(bi('14')), false);
    });

    it('should return false for a large composite that survives low‑prime trial division', function () {
      // 0x10007 = 65543, which is composite (prime factor 257 * 255)
      assert.strictEqual(runMillerRabin(bi('10007')), false);
    });
  });

  // -----------------------------------------------------------------------
  // 4.4 getPrng()
  // -----------------------------------------------------------------------
  describe('getPrng()', function () {

    it('should return an object with a nextBytes function', function () {
      const prng = getPrng();
      assert.ok(prng);
      assert.strictEqual(typeof prng.nextBytes, 'function');
    });

    it('nextBytes should fill an Uint8Array with values 0‑255', function () {
      const prng = getPrng();
      const arr = new Uint8Array(16);
      prng.nextBytes(arr);
      assert.strictEqual(arr.length, 16);
      for (const v of arr) {
        assert.ok(Number.isInteger(v));
        assert.ok(v >= 0 && v <= 0xFF);
      }
    });

    it('two successive calls should produce different byte sequences (probabilistic)', function () {
      const prng = getPrng();
      const a = new Uint8Array(8);
      const b = new Uint8Array(8);
      prng.nextBytes(a);
      prng.nextBytes(b);
      // Very unlikely that the two arrays are identical; if they are, the test
      // will be retried on the next run.
      const identical = a.every((v, i) => v === b[i]);
      assert.strictEqual(identical, false);
    });
  });

  // -----------------------------------------------------------------------
  // 4.5 _getMillerRabinTests()
  // -----------------------------------------------------------------------
  describe('_getMillerRabinTests()', function () {

    const thresholds = [
      { bits:  50, expected: 27 },
      { bits: 100, expected: 27 },
      { bits: 101, expected: 18 },
      { bits: 150, expected: 18 },
      { bits: 151, expected: 15 },
      { bits: 200, expected: 15 },
      { bits: 201, expected: 12 },
      { bits: 250, expected: 12 },
      { bits: 251, expected: 9 },
      { bits: 300, expected: 9 },
      { bits: 301, expected: 8 },
      { bits: 350, expected: 8 },
      { bits: 351, expected: 7 },
      { bits: 400, expected: 7 },
      { bits: 401, expected: 6 },
      { bits: 500, expected: 6 },
      { bits: 501, expected: 5 },
      { bits: 600, expected: 5 },
      { bits: 601, expected: 4 },
      { bits: 800, expected: 4 },
      { bits: 801, expected: 3 },
      { bits: 1250, expected: 3 },
      { bits: 1251, expected: 2 },
      { bits: 2000, expected: 2 }
    ];

    thresholds.forEach(({ bits, expected }) => {
      it(`should return ${expected} tests for ${bits}‑bit numbers`, function () {
        assert.strictEqual(_getMillerRabinTests(bits), expected);
      });
    });

    it('should always return at least 2 tests for very large bit lengths', function () {
      assert.ok(_getMillerRabinTests(5000) >= 2);
    });
  });
});
