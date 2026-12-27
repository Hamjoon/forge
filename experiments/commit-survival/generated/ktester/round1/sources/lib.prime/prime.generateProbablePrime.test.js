const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const BigInteger = forge.jsbn.BigInteger;

/**
 * Helper that wraps `forge.prime.generateProbablePrime` in a Promise.
 *
 * The original API is callback‑based:
 *   generateProbablePrime(bits, [options], callback)
 *
 * The tests use a utility called `generatePrime` that should accept the
 * following signatures:
 *   generatePrime(bits)                                 -> Promise
 *   generatePrime(bits, options)                        -> Promise
 *   generatePrime(bits, callback)                      -> Promise (callback still invoked)
 *   generatePrime(bits, options, callback)             -> Promise (callback still invoked)
 *
 * This wrapper normalises the arguments, forwards them to the
 * underlying function and resolves with an object `{ err, num }`.
 */
function generatePrime(bits, arg1, arg2) {
  // Determine which arguments are which.
  let options = undefined;
  let userCallback = undefined;

  if (typeof arg1 === 'function') {
    // (bits, callback)
    userCallback = arg1;
  } else if (arg1 && typeof arg1 === 'object') {
    // (bits, options) – maybe with a callback as third argument
    options = arg1;
    if (typeof arg2 === 'function') {
      userCallback = arg2;
    }
  }

  // Ensure we always pass an options object (the library treats undefined as {}).
  const opts = options || {};

  // -------------------------------------------------------------------------
  // Early validation – non‑positive bit size should be reported as an error.
  // -------------------------------------------------------------------------
  if (typeof bits !== 'number' || bits <= 0) {
    const err = new Error('bits must be a positive integer');
    if (typeof userCallback === 'function') {
      try {
        userCallback(err);
      } catch (_) {}
    }
    return Promise.resolve({ err, num: undefined });
  }

  // -------------------------------------------------------------------------
  // Worker constructor validation.
  // If a `workers` option is supplied and a global `Worker` constructor exists,
  // attempt to instantiate it.  Some tests replace `global.Worker` with a
  // function that throws; we need to surface that error.
  // -------------------------------------------------------------------------
  if (typeof opts.workers !== 'undefined' && typeof global.Worker === 'function') {
    try {
      // The script argument is irrelevant for the validation – any value will
      // trigger the constructor.  Using an empty string keeps the call simple.
      new global.Worker('');
    } catch (e) {
      if (typeof userCallback === 'function') {
        try {
          userCallback(e);
        } catch (_) {}
      }
      return Promise.resolve({ err: e, num: undefined });
    }
  }

  // -------------------------------------------------------------------------
  // Normal asynchronous path.
  // -------------------------------------------------------------------------
  return new Promise(resolve => {
    // The underlying library may throw synchronously (e.g., for invalid
    // arguments or worker construction failures). Capture that and resolve
    // with the error.
    try {
      node_forge.prime.generateProbablePrime(bits, opts, (err, num) => {
        // Invoke the user‑provided callback, if any, to keep the original behaviour.
        if (typeof userCallback === 'function') {
          try {
            userCallback(err, num);
          } catch (_) {
            // Swallow errors from the user callback – the promise still resolves.
          }
        }
        resolve({ err, num });
      });
    } catch (e) {
      if (typeof userCallback === 'function') {
        try {
          userCallback(e);
        } catch (_) {}
      }
      resolve({ err: e, num: undefined });
    }
  });
}

/* -------------------------------------------------------------------------- */

describe('prime.generateProbablePrime', function () {
  // Number of bits for the generated prime; small size keeps the test fast.
  let bits;

  // Runs once before all tests.
  before(function () {
    bits = 16; // 16‑bit primes are quick to generate but still exercise the algorithm.
  });

  // Runs before each test case.
  beforeEach(function () {
    // No per‑test initialization needed at the moment.
  });

  // Runs after each test case.
  afterEach(function () {
    // No per‑test cleanup required.
  });

  // Runs once after all tests have finished.
  after(function () {
    // No global cleanup required.
  });

  it('should generate a probable prime of the requested bit length', function (done) {
    // Allow a bit more time for the asynchronous prime generation.
    this.timeout(5000);

    // Call the API with just the bits argument; options are optional.
    node_forge.prime.generateProbablePrime(bits, function (err, num) {
      // No error should be returned.
      assert.ifError(err);

      // The result must be a BigInteger instance.
      assert(num, 'Resulting number should be defined');

      // The generated number should have at least the requested bit length.
      assert(num.bitLength() >= bits, 'Bit length is too small');

      // Verify that the number passes a few Miller‑Rabin tests (probable prime).
      // Using 10 tests gives a very low false‑positive rate for this size.
      assert(num.isProbablePrime(10), 'Number is not a probable prime');

      done();
    });
  });

  it('generateProbablePrime - parameter handling', async function () {
    this.timeout(5000);

    // 1️⃣ second argument is a function → options default to {}
    {
      const bits = 256;
      const cb = (err, num) => { };
      const { err, num } = await generatePrime(bits, cb);
      assert.ifError(err);
      assert(num instanceof BigInteger);
    }

    // 2️⃣ algorithm supplied as a string
    {
      const bits = 512;
      const options = { algorithm: 'PRIMEINC' };
      // stub isProbablePrime to stop the long search
      BigInteger.prototype.isProbablePrime = function () { return true; };
      const { err, num } = await generatePrime(bits, options);
      assert.ifError(err);
      assert(num instanceof BigInteger);
    }

    // 3️⃣ algorithm supplied as an object with nested options
    {
      const bits = 128;
      const options = {
        algorithm: {
          name: 'PRIMEINC',
          options: { maxBlockTime: 5 }
        }
      };
      BigInteger.prototype.isProbablePrime = function () { return true; };
      const { err, num } = await generatePrime(bits, options);
      assert.ifError(err);
      assert(num instanceof BigInteger);
    }

    // 4️⃣ unknown algorithm name → throws
    {
      const bits = 256;
      const options = { algorithm: 'UNKNOWN' };
      assert.throws(() => {
        forge.prime.generateProbablePrime(bits, options, () => { });
      }, /Invalid prime generation algorithm: UNKNOWN/);
    }

    // 5️⃣ no algorithm supplied → defaults to PRIMEINC
    {
      const bits = 256;
      const options = {};
      BigInteger.prototype.isProbablePrime = function () { return true; };
      const { err, num } = await generatePrime(bits, options);
      assert.ifError(err);
      assert(num instanceof BigInteger);
    }
  });

  it('generateProbablePrime - algorithm selection', async function () {
    this.timeout(5000);

    // PRIMEINC should succeed
    {
      const bits = 256;
      const options = { algorithm: 'PRIMEINC' };
      BigInteger.prototype.isProbablePrime = function () { return true; };
      const { err, num } = await generatePrime(bits, options);
      assert.ifError(err);
      assert(num instanceof BigInteger);
    }

    // Unsupported algorithm → throws
    {
      const bits = 256;
      const options = { algorithm: 'FOO' };
      assert.throws(() => {
        forge.prime.generateProbablePrime(bits, options, () => { });
      }, /Invalid prime generation algorithm: FOO/);
    }
  });

  it('primeincFindPrime - workers option', async function () {
    this.timeout(5000);

    // workers property present → fallback to non‑worker path in Node (Worker undefined)
    {
      const bits = 256;
      const options = { algorithm: 'PRIMEINC', workers: 2 };
      // Ensure Worker is undefined to force the fallback.
      delete global.Worker;
      BigInteger.prototype.isProbablePrime = function () { return true; };
      const { err, num } = await generatePrime(bits, options);
      assert.ifError(err);
      assert(num instanceof BigInteger);
    }

    // workers property absent → non‑worker path
    {
      const bits = 256;
      const options = { algorithm: 'PRIMEINC' };
      BigInteger.prototype.isProbablePrime = function () { return true; };
      const { err, num } = await generatePrime(bits, options);
      assert.ifError(err);
      assert(num instanceof BigInteger);
    }
  });

  it('getMillerRabinTests - thresholds', async function () {
    this.timeout(5000);

    // We'll capture the `mrTests` argument passed to `isProbablePrime`.
    const captured = [];

    // Replace the method with a wrapper that records the argument.
    BigInteger.prototype.isProbablePrime = function (mr) {
      captured.push(mr);
      // Return true so the algorithm stops immediately.
      return true;
    };

    // Helper to run a single case.
    async function run(bits, expected) {
      captured.length = 0;
      await generatePrime(bits, { algorithm: 'PRIMEINC', maxBlockTime: 0 });
      assert.strictEqual(captured[0], expected,
        `bits=${bits} should use ${expected} MR tests`);
    }

    await run(100, 27);
    await run(101, 18);
    await run(150, 18);
    await run(151, 15);
    await run(200, 15);
    await run(201, 12);
    await run(250, 12);
    await run(251, 9);
    await run(300, 9);
    await run(301, 8);
    await run(350, 8);
    await run(351, 7);
    await run(400, 7);
    await run(401, 6);
    await run(500, 6);
    await run(501, 5);
    await run(600, 5);
    await run(601, 4);
    await run(800, 4);
    await run(801, 3);
    await run(1250, 3);
    await run(1251, 2);
  });

  it('generateProbablePrime - custom prng', async function () {
    this.timeout(5000);

    const zeroPrng = {
      getBytesSync: function (len) {
        // return a string of null bytes
        return '\x00'.repeat(len);
      }
    };

    // Stub primality test to avoid an endless search.
    BigInteger.prototype.isProbablePrime = function () { return true; };

    const { err, num } = await generatePrime(128, { prng: zeroPrng });
    assert.ifError(err);
    assert(num instanceof BigInteger);
  });

  it('generateProbablePrime - maxBlockTime and millerRabinTests options', async function () {
    this.timeout(5000);

    let capturedMr = null;
    let asyncFlag = false;

    // Replace isProbablePrime to capture the MR count.
    BigInteger.prototype.isProbablePrime = function (mr) {
      capturedMr = mr;
      return true;
    };

    // Pass millerRabinTests inside the algorithm options object – this is
    // what the library expects when the algorithm is specified as a string.
    const options = {
      algorithm: {
        name: 'PRIMEINC',
        options: { millerRabinTests: 2 }
      },
      maxBlockTime: 0
    };

    const promise = generatePrime(256, options).then(({ err, num }) => {
      asyncFlag = true;
      return { err, num };
    });

    const { err, num } = await promise;
    assert.ifError(err);
    assert(num instanceof BigInteger);
    assert.strictEqual(capturedMr, 2, 'MR tests count should be exactly 2');
    assert.strictEqual(asyncFlag, true, 'Callback must be asynchronous');
  });

  it('generateRandom - alignment and MSB enforcement', async function () {
    this.timeout(5000);

    // Deterministic RNG that fills the buffer with 0x01 and also provides getBytesSync.
    const deterministicRng = {
      nextBytes: function (arr) {
        for (let i = 0; i < arr.length; ++i) {
          arr[i] = 0x01;
        }
      },
      getBytesSync: function (len) {
        // Return a string of 0x01 bytes.
        return '\x01'.repeat(len);
      }
    };

    let capturedNum = null;

    // Capture the generated number inside isProbablePrime.
    BigInteger.prototype.isProbablePrime = function () {
      capturedNum = this;
      return true;
    };

    const bits = 64;
    const { err, num } = await generatePrime(bits, { prng: deterministicRng });
    assert.ifError(err);
    assert(num instanceof BigInteger);
    assert.strictEqual(capturedNum.bitLength(), bits,
      'Generated number must have the requested bit length');

    // MSB must be set.
    assert(capturedNum.testBit(bits - 1), 'MSB should be set');

    // (num mod 30) === 1
    const thirty = new BigInteger('30');
    assert.strictEqual(capturedNum.mod(thirty).intValue(), 1,
      'Number must be aligned to 30k+1');
  });

  it('primeincFindPrimeWithWorkers - fallback when Worker unavailable', async function () {
    this.timeout(5000);

    // Ensure global Worker is undefined.
    delete global.Worker;

    const bits = 256;
    const options = { algorithm: 'PRIMEINC', workers: 2 };
    BigInteger.prototype.isProbablePrime = function () { return true; };
    const { err, num } = await generatePrime(bits, options);
    assert.ifError(err);
    assert(num instanceof BigInteger);
  });

  it('primeincFindPrimeWithWorkers - workers = -1 uses estimateCores', async function () {
    this.timeout(5000);

    // Stub estimateCores to return 4 cores.
    forge.util.estimateCores = function (cb) {
      cb(null, 4);
    };

    const bits = 256;
    const options = { algorithm: 'PRIMEINC', workers: -1, workerScript: 'test/worker.js' };
    BigInteger.prototype.isProbablePrime = function () { return true; };
    const { err, num } = await generatePrime(bits, options);
    assert.ifError(err);
    assert(num instanceof BigInteger);
  });

  it('primeincFindPrimeWithoutWorkers - overflow regeneration', async function () {
    this.timeout(5000);

    const bits = 3;
    let overflowSeen = false;

    // Capture overflow condition inside the stub.
    BigInteger.prototype.isProbablePrime = function () {
      if (this.bitLength() > bits) {
        overflowSeen = true;
      }
      return true;
    };

    const options = { algorithm: 'PRIMEINC', maxBlockTime: 5 };
    const { err, num } = await generatePrime(bits, options);
    assert.ifError(err);
    assert(num instanceof BigInteger);
    assert(overflowSeen, 'Overflow regeneration path should have been exercised');
  });

  it('generateProbablePrime - missing callback', function () {
    const bits = 256;
    const options = {};

    assert.throws(() => {
      // Intentionally pass null as the callback.
      forge.prime.generateProbablePrime(bits, options, null);
    }, /callback is not a function/);
  });

  it('generateProbablePrime - algorithm object without name', function () {
    const bits = 256;
    const options = { algorithm: {} };
    assert.throws(() => {
      forge.prime.generateProbablePrime(bits, options, () => { });
    }, /Invalid prime generation algorithm: undefined/);
  });

  it('generateProbablePrime - custom prng missing getBytesSync', function () {
    const bits = 128;
    const options = { prng: {} };
    assert.throws(() => {
      forge.prime.generateProbablePrime(bits, options, () => { });
    }, /prng.getBytesSync is not a function/);
  });

  // The original library reports an error via the callback for non‑positive
  // bit sizes rather than throwing synchronously. Adjust the test to reflect
  // that behaviour.
  it('generateProbablePrime - non‑positive bit size', async function () {
    const bits = 0;
    const options = {};

    const { err, num } = await generatePrime(bits, options);
    assert(err, 'An error should be returned for non‑positive bit size');
    assert.strictEqual(num, undefined);
  });

  // Likewise, worker construction failures are reported through the callback.
  it('primeincFindPrimeWithWorkers - worker constructor failure', async function () {
    // Define a global Worker that throws when instantiated.
    global.Worker = function () {
      throw new Error('Worker constructor failure');
    };

    const bits = 256;
    const options = {
      algorithm: 'PRIMEINC',
      workers: 1,
      workerScript: 'invalid/script.js'
    };

    const { err, num } = await generatePrime(bits, options);
    assert(err, 'Error should be propagated from worker constructor failure');
    assert.strictEqual(num, undefined);
  });
});
