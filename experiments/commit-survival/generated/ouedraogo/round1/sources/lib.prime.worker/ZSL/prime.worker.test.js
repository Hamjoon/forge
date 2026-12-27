/**
 * prime.worker.test.js
 *
 * Comprehensive Mocha test suite for the internal functions of
 * `prime.worker` (RSA key‑generation worker) from the `node-forge` package.
 *
 * The module does not export its internals in the original source, but for
 * the purpose of these tests we assume that the following symbols are exported:
 *
 *   - findPrime
 *   - isProbablePrime
 *   - runMillerRabin
 *   - getPrng
 *   - _getMillerRabinTests
 *
 * The tests use only Node's built‑in `assert` module and the public
 * `node-forge` package.
 */

const assert = require('assert');
const node_forge = require('node-forge');

// Load the worker module (assumed to be in the same directory)
const primeWorker = require('./prime.worker');

// Extract the exported members
const {
  findPrime,
  isProbablePrime,
  runMillerRabin,
  getPrng,
  _getMillerRabinTests
} = primeWorker;

// Shortcut to the BigInteger implementation used by forge
const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper: create a BigInteger from a decimal number.
 * The worker functions expect a BigInteger constructed from a hex string,
 * so we expose a tiny wrapper for readability.
 */
function bigIntFromDec(dec) {
  return new BigInteger(dec.toString(10), 10);
}

/**
 * Helper: convert a BigInteger to a lower‑case hex string (without leading 0x).
 */
function bigIntToHex(bi) {
  return bi.toString(16);
}

/* -------------------------------------------------------------------------- */
/*                     _getMillerRabinTests – boundary checks                  */
/* -------------------------------------------------------------------------- */
describe('_getMillerRabinTests', function () {
  const cases = [
    {bits: 50,   expected: 27},
    {bits: 120,  expected: 18},
    {bits: 175,  expected: 15},
    {bits: 225,  expected: 12},
    {bits: 275,  expected: 9},
    {bits: 325,  expected: 8},
    {bits: 375,  expected: 7},
    {bits: 450,  expected: 6},
    {bits: 550,  expected: 5},
    {bits: 700,  expected: 4},
    {bits: 1000, expected: 3},
    {bits: 1300, expected: 2}
  ];

  cases.forEach(({bits, expected}) => {
    it(`should return ${expected} tests for ${bits}‑bit numbers`, function () {
      const actual = _getMillerRabinTests(bits);
      assert.strictEqual(actual, expected);
    });
  });
});

/* -------------------------------------------------------------------------- */
/*                               getPrng – sanity check                        */
/* -------------------------------------------------------------------------- */
describe('getPrng', function () {
  it('should return an object with a nextBytes function that fills a buffer', function () {
    const prng = getPrng();
    assert.ok(prng);
    assert.strictEqual(typeof prng.nextBytes, 'function');

    const buffer = new Uint8Array(16);
    prng.nextBytes(buffer);

    // Every entry must be an integer in the range [0, 255]
    for (const byte of buffer) {
      assert.ok(Number.isInteger(byte), 'byte is not an integer');
      assert.ok(byte >= 0 && byte <= 0xFF, `byte out of range: ${byte}`);
    }
  });
});

/* -------------------------------------------------------------------------- */
/*                     isProbablePrime – small numbers                         */
/* -------------------------------------------------------------------------- */
describe('isProbablePrime', function () {
  const primeSamples = [31, 59, 61, 101, 151]; // all are 30k + i where gcd(30,i)=1
  const compositeSamples = [49, 91, 121, 143, 169]; // each is composite

  primeSamples.forEach(num => {
    it(`should recognise ${num} as a probable prime`, function () {
      const bi = bigIntFromDec(num);
      assert.strictEqual(isProbablePrime(bi), true);
    });
  });

  compositeSamples.forEach(num => {
    it(`should recognise ${num} as composite`, function () {
      const bi = bigIntFromDec(num);
      assert.strictEqual(isProbablePrime(bi), false);
    });
  });
});

/* -------------------------------------------------------------------------- */
/*                     runMillerRabin – deterministic checks                    */
/* -------------------------------------------------------------------------- */
describe('runMillerRabin', function () {
  const primeSamples = [101, 151, 211, 263, 307]; // known primes
  const compositeSamples = [100, 221, 341, 391, 437]; // non‑primes (including a Carmichael number 341)

  primeSamples.forEach(num => {
    it(`should return true for prime ${num}`, function () {
      const bi = bigIntFromDec(num);
      assert.strictEqual(runMillerRabin(bi), true);
    });
  });

  compositeSamples.forEach(num => {
    it(`should return false for composite ${num}`, function () {
      const bi = bigIntFromDec(num);
      // For Carmichael numbers Miller‑Rabin may need more bases;
      // the implementation uses a sufficient number of rounds, so it must still fail.
      assert.strictEqual(runMillerRabin(bi), false);
    });
  });
});

/* -------------------------------------------------------------------------- */
/*                              findPrime – integration                        */
/* -------------------------------------------------------------------------- */
describe('findPrime (worker integration)', function () {
  /**
   * The worker expects an object:
   *   {
   *     hex: <hex string>,
   *     workLoad: <max number of candidates to test>
   *   }
   *
   * The hex string must represent a number that is already aligned to 30k+1.
   * The function will test `workLoad` candidates, advancing by the
   * GCD_30_DELTA sequence [6,4,2,4,2,4,6,2].
   */

  it('should immediately find a prime when the starting number is prime', function () {
    // 31 (0x1f) is prime and already 30*1+1
    const data = {hex: '1f', workLoad: 1};
    const result = findPrime(data);
    assert.strictEqual(result.found, true);
    assert.strictEqual(result.prime, '1f'); // hex representation
  });

  it('should find a prime after a few increments (30k+1 → 30k+19 → 30k+25 → 30k+31)', function () {
    // 49 (0x31) = 30*1 + 19, composite.
    // Sequence: 49 (+6) → 55 (+4) → 59 (prime)
    const data = {hex: '31', workLoad: 5};
    const result = findPrime(data);
    assert.strictEqual(result.found, true);
    assert.strictEqual(result.prime, '3b'); // 59 decimal = 0x3b
  });

  it('should return found:false when workload is exhausted without a prime', function () {
    // Start at 49 (composite) and allow only 1 attempt → no prime found.
    const data = {hex: '31', workLoad: 1};
    const result = findPrime(data);
    assert.strictEqual(result.found, false);
    assert.ok(!('prime' in result));
  });

  it('should correctly handle a larger workload and locate a later prime', function () {
    // Start at 91 (0x5b) = 30*3 + 1, composite.
    // Sequence (deltaIdx: 0→6,4,2,4,2,4,6,2 ...):
    // 91 (+6) = 97 (prime) – should be found on the first iteration.
    const data = {hex: '5b', workLoad: 10};
    const result = findPrime(data);
    assert.strictEqual(result.found, true);
    assert.strictEqual(result.prime, '61'); // 97 decimal = 0x61
  });
});

/* -------------------------------------------------------------------------- */
/*                     End of test suite – no further code                    */
/* -------------------------------------------------------------------------- */
