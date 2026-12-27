/**
 * Mocha test suite for the internal prime worker functions of
 * the `node-forge` package.
 *
 * The worker is not exported directly, but its public helpers are
 * reachable via `forge.prime`.
 *
 * Functions under test:
 *   - findPrime
 *   - isProbablePrime
 *   - runMillerRabin
 *   - getPrng
 *   - _getMillerRabinTests
 *
 * All tests use only Node's built‑in `assert` module and the
 * `node-forge` package.
 */

const assert = require('assert');
const forge = require('node-forge');

// Helper shortcuts
const {BigInteger} = forge.jsbn;
const prime = forge.prime;   // contains the functions we need

/**
 * Utility to create a BigInteger from a hex string (lower‑case, no 0x prefix)
 */
function BI(hex) {
  return new BigInteger(hex, 16);
}

/* -------------------------------------------------------------------------
 * _getMillerRabinTests – verify the lookup table for the required number
 * of Miller‑Rabin iterations.
 * ------------------------------------------------------------------------- */
describe('_getMillerRabinTests', function () {
  const testCases = [
    {bits:  50, expected: 27},
    {bits: 100, expected: 27},
    {bits: 101, expected: 18},
    {bits: 150, expected: 18},
    {bits: 151, expected: 15},
    {bits: 200, expected: 15},
    {bits: 201, expected: 12},
    {bits: 250, expected: 12},
    {bits: 251, expected: 9},
    {bits: 300, expected: 9},
    {bits: 301, expected: 8},
    {bits: 350, expected: 8},
    {bits: 351, expected: 7},
    {bits: 400, expected: 7},
    {bits: 401, expected: 6},
    {bits: 500, expected: 6},
    {bits: 501, expected: 5},
    {bits: 600, expected: 5},
    {bits: 601, expected: 4},
    {bits: 800, expected: 4},
    {bits: 801, expected: 3},
    {bits: 1250, expected: 3},
    {bits: 1251, expected: 2},
    {bits: 2000, expected: 2}
  ];

  testCases.forEach(({bits, expected}) => {
    it(`returns ${expected} tests for ${bits} bits`, function () {
      assert.strictEqual(prime._getMillerRabinTests(bits), expected);
    });
  });
});

/* -------------------------------------------------------------------------
 * getPrng – basic sanity check of the pseudo‑random generator API
 * ------------------------------------------------------------------------- */
describe('getPrng', function () {
  it('returns an object with a nextBytes method that fills an Uint8Array', function () {
    const prng = prime.getPrng();
    assert.strictEqual(typeof prng.nextBytes, 'function');

    const buf = new Uint8Array(16);
    prng.nextBytes(buf);
    // Every element should be an integer in [0,255]
    for (let i = 0; i < buf.length; ++i) {
      assert.ok(Number.isInteger(buf[i]), `byte ${i} is not an integer`);
      assert.ok(buf[i] >= 0 && buf[i] <= 255, `byte ${i} out of range`);
    }
  });
});

/* -------------------------------------------------------------------------
 * isProbablePrime – check known primes and composites.
 * ------------------------------------------------------------------------- */
describe('isProbablePrime', function () {
  const knownPrimes = [
    '2',   // low prime, special case (function skips even checks)
    '3',
    '5',
    '7',
    '11',
    '13',
    '17',
    '19',
    '23',
    '29',
    '31',
    '61',
    '101',
    '521',               // a 9‑bit prime
    '104729'             // 10000th prime, 17 bits
  ];

  const knownComposites = [
    '4',
    '6',
    '8',
    '9',
    '15',
    '21',
    '25',
    '35',
    '49',
    '91',                // 7 * 13
    '561',               // Carmichael number (3 * 11 * 17)
    '1105',              // Carmichael number (5 * 13 * 17)
    '1729'               // Carmichael number (7 * 13 * 19)
  ];

  knownPrimes.forEach(hex => {
    it(`recognises prime ${hex} (hex) as probable prime`, function () {
      const n = BI(hex);
      assert.strictEqual(prime.isProbablePrime(n), true);
    });
  });

  knownComposites.forEach(hex => {
    it(`recognises composite ${hex} (hex) as non‑prime`, function () {
      const n = BI(hex);
      assert.strictEqual(prime.isProbablePrime(n), false);
    });
  });

  it('returns false for even numbers greater than 2', function () {
    const even = BI('10'); // 16 decimal
    assert.strictEqual(prime.isProbablePrime(even), false);
  });
});

/* -------------------------------------------------------------------------
 * runMillerRabin – direct invocation on BigInteger values.
 * ------------------------------------------------------------------------- */
describe('runMillerRabin', function () {
  it('returns true for a known prime (61)', function () {
    const p = BI('3d'); // 61 decimal
    assert.strictEqual(prime.runMillerRabin(p), true);
  });

  it('returns false for a known composite (91)', function () {
    const c = BI('5b'); // 91 decimal
    assert.strictEqual(prime.runMillerRabin(c), false);
  });

  it('correctly rejects a Carmichael number (561)', function () {
    const carmichael = BI('231'); // 561 decimal
    // Miller‑Rabin with enough rounds should detect compositeness
    assert.strictEqual(prime.runMillerRabin(carmichael), false);
  });
});

/* -------------------------------------------------------------------------
 * findPrime – integration test exercising the whole search loop.
 * ------------------------------------------------------------------------- */
describe('findPrime (worker entry point)', function () {
  /**
   * Helper that mimics the message format expected by the worker.
   *
   * @param {string} hex   – hex string (lower‑case, no 0x)
   * @param {number} workLoad – number of candidates to test
   * @returns {object} result from findPrime
   */
  function runFindPrime(hex, workLoad) {
    return prime.findPrime({hex, workLoad});
  }

  it('finds the prime 31 (0x1f) immediately with workLoad = 1', function () {
    const result = runFindPrime('1f', 1);
    assert.strictEqual(result.found, true);
    assert.strictEqual(result.prime, '1f');
  });

  it('finds the next prime after 31 when workload > 1', function () {
    // 0x1f = 31 (prime). The next candidate (30k+7) would be 37.
    const result = runFindPrime('1f', 3);
    // Since the first candidate is already prime, the function returns it.
    assert.strictEqual(result.found, true);
    assert.strictEqual(result.prime, '1f');
  });

  it('returns found: false when workload is exhausted without a prime', function () {
    // Choose a starting value that is **not** prime and set a tiny workload.
    // 0x1e = 30 (30k+0) – not aligned, but the algorithm will still step.
    const result = runFindPrime('1e', 0); // zero iterations => immediate failure
    assert.strictEqual(result.found, false);
    assert.strictEqual(result.prime, undefined);
  });

  it('searches forward and eventually finds a prime within the workload', function () {
    // Start at 0x23 = 35 (30k+5, composite). The next primes in the 30k+* sequence are:
    // 0x25 (37) → prime. Provide enough workload to reach it.
    const result = runFindPrime('23', 2);
    assert.strictEqual(result.found, true);
    // 0x25 is 37 in hex.
    assert.strictEqual(result.prime, '25');
  });
});
