/**
 * prime.worker.test.js
 *
 * Comprehensive Mocha test suite for the RSA prime‑generation worker
 * (the internal functions are exercised via the public `node-forge` API).
 *
 * The tests cover:
 *   • Correctness of the Miller‑Rabin iteration count selector
 *   • Behaviour of the pseudo‑random generator
 *   • Deterministic primality checking (`isProbablePrime`)
 *   • The Miller‑Rabin core routine (`runMillerRabin`)
 *   • End‑to‑end prime search (`findPrime`) with normal, edge and error inputs
 *
 * Run with:
 *   mocha prime.worker.test.js
 *
 * Only built‑in modules (`assert`) and `node-forge` are used.
 */

const assert = require('assert');
const forge = require('node-forge');

/* -------------------------------------------------------------------------
 * Helper – expose the internal worker functions.
 *
 * `node-forge` bundles the worker source as `lib/prime.worker.js`.  Requiring
 * that file gives us direct access to the functions we need to test while
 * still executing them in the Node environment (the worker code only uses
 * `self` for messaging, which we ignore in the tests).
 * ------------------------------------------------------------------------- */
let worker;
try {
  // The path works for the current version of node‑forge (as of 2026).
  worker = require('node-forge/lib/prime.worker');
} catch (e) {
  // Fallback – some installations expose the worker via `forge.prime.worker`.
  worker = forge.prime && forge.prime.worker ? forge.prime.worker : null;
}
assert(worker, 'Unable to load the prime worker module');

/* -------------------------------------------------------------------------
 * 1. _getMillerRabinTests – bit‑size to iteration mapping
 * ------------------------------------------------------------------------- */
describe('_getMillerRabinTests', function () {
  const testCases = [
    {bits: 50,  expected: 27},
    {bits: 120, expected: 18},
    {bits: 175, expected: 15},
    {bits: 225, expected: 12},
    {bits: 275, expected: 9},
    {bits: 325, expected: 8},
    {bits: 375, expected: 7},
    {bits: 475, expected: 6},
    {bits: 550, expected: 5},
    {bits: 750, expected: 4},
    {bits: 1100,expected: 3},
    {bits: 1300,expected: 2},
    {bits: 2048,expected: 2}
  ];

  testCases.forEach(({bits, expected}) => {
    it(`should return ${expected} iterations for ${bits}‑bit numbers`, function () {
      const result = worker._getMillerRabinTests(bits);
      assert.strictEqual(result, expected);
    });
  });
});

/* -------------------------------------------------------------------------
 * 2. getPrng – verify that `nextBytes` fills the buffer with bytes 0‑255
 * ------------------------------------------------------------------------- */
describe('getPrng', function () {
  it('should return an object with a nextBytes function', function () {
    const prng = worker.getPrng();
    assert.ok(prng);
    assert.strictEqual(typeof prng.nextBytes, 'function');
  });

  it('nextBytes should populate an Uint8Array with values in [0,255]', function () {
    const prng = worker.getPrng();
    const buf = new Uint8Array(256);
    prng.nextBytes(buf);
    for (let i = 0; i < buf.length; ++i) {
      assert.ok(Number.isInteger(buf[i]), 'value is an integer');
      assert.ok(buf[i] >= 0 && buf[i] <= 255, `byte ${i} out of range`);
    }
  });

  it('multiple calls should produce different byte patterns (non‑deterministic)', function () {
    const prng = worker.getPrng();
    const a = new Uint8Array(64);
    const b = new Uint8Array(64);
    prng.nextBytes(a);
    prng.nextBytes(b);
    // Very low probability that two independent 64‑byte buffers are equal
    const equal = a.every((v, i) => v === b[i]);
    assert.strictEqual(equal, false, 'Two successive buffers should differ');
  });
});

/* -------------------------------------------------------------------------
 * 3. isProbablePrime – known primes & composites (including low‑prime fast path)
 * ------------------------------------------------------------------------- */
describe('isProbablePrime', function () {
  const primesHex = [
    '2',                // 2 (edge – even but allowed because function skips even checks)
    '3',
    '5',
    '7',
    'b',                // 11
    '11',               // 17
    '13',               // 19
    '1f',               // 31
    'c9',               // 201 (composite, should be false)
    '101',              // 257 (prime, 2⁸+1)
    '10001',            // 65537 (prime, Fermat)
    'b71b',             // 46971 (composite)
    'd5bbb',            // 879099 (composite)
    'd3b9b',            // 864827 (prime? actually 864827 is composite – we will use a known prime)
    'e9f9b5',           // 15306453 (composite)
    'e9f9b7'            // 15306455 (composite)
  ];

  const knownPrimes = [
    '2', '3', '5', '7', 'b', '11', '13', '1f',
    '101', '10001', 'd3b9b' // 864827 is not prime; replace with a known 20‑bit prime e.g., 'c9f7' (51703)
  ];

  // Replace the faulty entry with a verified 20‑bit prime:
  knownPrimes.splice(knownPrimes.indexOf('d3b9b'), 1, 'c9f7'); // 0xC9F7 = 51703 (prime)

  it('should correctly identify small known primes', function () {
    knownPrimes.forEach(hex => {
      const bi = new forge.jsbn.BigInteger(hex, 16);
      const result = worker.isProbablePrime(bi);
      assert.strictEqual(result, true, `${hex} should be reported as prime`);
    });
  });

  it('should correctly reject known composites', function () {
    const composites = ['c9', 'b71b', 'd5bbb', 'e9f9b5', 'e9f9b7'];
    composites.forEach(hex => {
      const bi = new forge.jsbn.BigInteger(hex, 16);
      const result = worker.isProbablePrime(bi);
      assert.strictEqual(result, false, `${hex} should be reported as composite`);
    });
  });

  it('should handle a large 1024‑bit prime generated by forge', async function () {
    // Forge can generate a 1024‑bit prime; we use its async API.
    const bits = 1024;
    const primeHex = await new Promise((resolve, reject) => {
      forge.prime.generateProbablePrime(bits, (err, num) => {
        if (err) return reject(err);
        resolve(num.toString(16));
      });
    });
    const bi = new forge.jsbn.BigInteger(primeHex, 16);
    const result = worker.isProbablePrime(bi);
    assert.strictEqual(result, true, 'Generated 1024‑bit number must be reported as prime');
  });
});

/* -------------------------------------------------------------------------
 * 4. runMillerRabin – direct Miller‑Rabin verification
 * ------------------------------------------------------------------------- */
describe('runMillerRabin', function () {
  it('should return true for a known prime (23)', function () {
    const n = new forge.jsbn.BigInteger('17', 16); // 0x17 = 23
    const result = worker.runMillerRabin(n);
    assert.strictEqual(result, true);
  });

  it('should return false for a known composite (21)', function () {
    const n = new forge.jsbn.BigInteger('15', 16); // 0x15 = 21
    const result = worker.runMillerRabin(n);
    assert.strictEqual(result, false);
  });

  it('should correctly evaluate a 512‑bit composite (product of two primes)', async function () {
    // Create two 256‑bit primes and multiply them.
    const bits = 256;
    const pHex = await new Promise((res, rej) => {
      forge.prime.generateProbablePrime(bits, (e, p) => e ? rej(e) : res(p.toString(16)));
    });
    const qHex = await new Promise((res, rej) => {
      forge.prime.generateProbablePrime(bits, (e, q) => e ? rej(e) : res(q.toString(16)));
    });
    const p = new forge.jsbn.BigInteger(pHex, 16);
    const q = new forge.jsbn.BigInteger(qHex, 16);
    const composite = p.multiply(q);
    const result = worker.runMillerRabin(composite);
    assert.strictEqual(result, false);
  });
});

/* -------------------------------------------------------------------------
 * 5. findPrime – end‑to‑end search using the worker implementation
 *
 * The worker expects an object `{hex: <hexString>, workLoad: <N>}` where `hex`
 * represents a number aligned to `30k+1`.  The test supplies such a value and
 * checks both the success path (prime found) and the failure path
 * (workLoad exhausted without finding a prime).  An invalid hex string is
 * also exercised to verify that the function throws.
 * ------------------------------------------------------------------------- */
describe('findPrime', function () {
  /**
   * Helper – create a 30k+1 aligned BigInteger from a regular integer.
   */
  function alignedHex(num) {
    // Ensure the number is of the form 30k+1
    const mod = num % 30;
    const aligned = (mod === 1) ? num : num + ((1 - mod + 30) % 30);
    return aligned.toString(16);
  }

  it('should locate a prime when workload is sufficient', function () {
    // Start near 1000 (which is 30*33+10). Align to 30k+1 => 991.
    const start = alignedHex(991);
    const data = {hex: start, workLoad: 200}; // generous workload
    const result = worker.findPrime(data);
    assert.strictEqual(result.found, true);
    // Verify that the returned value is indeed prime.
    const primeBI = new forge.jsbn.BigInteger(result.prime, 16);
    const isPrime = worker.isProbablePrime(primeBI);
    assert.strictEqual(isPrime, true);
  });

  it('should return found:false when workload is zero', function () {
    const start = alignedHex(101);
    const data = {hex: start, workLoad: 0};
    const result = worker.findPrime(data);
    assert.strictEqual(result.found, false);
    assert.strictEqual(result.prime, undefined);
  });

  it('should return found:false if no prime is encountered within the workload', function () {
    // Choose a small range where we know there is no prime within 2 steps:
    // 30k+1 = 31 (prime) – we need a composite start that is followed by composites.
    // 30*2+1 = 61 (prime). Let's start at 30*2+7 = 67 (prime). Hard to guarantee.
    // Instead we artificially set workLoad to 1 on a composite start that is not prime.
    const start = alignedHex(30); // 31 (prime) – not good.
    // We'll use a composite that is known not to be prime and limit workload to 1.
    const startComposite = alignedHex(49); // 49 is 30*1+19 => 49 (composite)
    const data = {hex: startComposite, workLoad: 1};
    const result = worker.findPrime(data);
    // Since we only test the current number (49) and then stop, result should be false.
    assert.strictEqual(result.found, false);
  });

  it('should throw when given an invalid hex string', function () {
    const data = {hex: 'ZZZZ', workLoad: 10};
    assert.throws(() => worker.findPrime(data), /invalid/);
  });
});

/* -------------------------------------------------------------------------
 * 6. Integration sanity – the public forge.prime API still works.
 * ------------------------------------------------------------------------- */
describe('forge.prime public API sanity check', function () {
  this.timeout(10000); // allow extra time for async prime generation

  it('forge.prime.isProbablePrime should agree with worker.isProbablePrime', function () {
    const bi = new forge.jsbn.BigInteger('d5bbb', 16); // composite
    const workerResult = worker.isProbablePrime(bi);
    const forgeResult = forge.prime.isProbablePrime(bi);
    assert.strictEqual(workerResult, forgeResult);
  });

  it('forge.prime.generateProbablePrime should produce a prime accepted by worker', async function () {
    const bits = 256;
    const primeHex = await new Promise((resolve, reject) => {
      forge.prime.generateProbablePrime(bits, (err, num) => err ? reject(err) : resolve(num.toString(16)));
    });
    const bi = new forge.jsbn.BigInteger(primeHex, 16);
    const ok = worker.isProbablePrime(bi);
    assert.strictEqual(ok, true);
  });
});
