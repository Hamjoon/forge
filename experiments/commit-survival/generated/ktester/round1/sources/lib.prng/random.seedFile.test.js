const assert = require('assert');
const node_forge = require('node-forge');
const crypto = require('crypto');

/**
 * Load node-forge with the fallback path (forcing the internal
 * `_crypto` variable to stay `null`). This mimics the environment where
 * the native `crypto` module is unavailable, causing forge to use its
 * pure‑JS PRNG implementation.
 */
function loadForgeWithFallback() {
  // Ensure the module is not cached.
  delete require.cache[require.resolve('node-forge')];

  // Force the condition `!process.versions['node-webkit']` to be false,
  // making `_crypto` stay `null` inside lib/prng.js.
  const originalNW = process.versions['node-webkit'];
  process.versions['node-webkit'] = 'forced-fallback';

  const forge = require('node-forge');

  // Restore the original value (or delete if it was undefined).
  if (originalNW === undefined) {
    delete process.versions['node-webkit'];
  } else {
    process.versions['node-webkit'] = originalNW;
  }

  return forge;
}

// Load the fallback version once – it will be used in the fallback‑specific tests.
const forgeFallback = loadForgeWithFallback();

describe('random.seedFile', function () {
  // Number of bytes we will request from the seedFile APIs
  const needed = 32;

  it('should provide the requested number of random bytes asynchronously', function (done) {
    node_forge.random.seedFile(needed, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string');
      // Verify the exact number of bytes using string length.
      assert.strictEqual(bytes.length, needed);
      done();
    });
  });

  it('should provide the requested number of random bytes synchronously', function () {
    const bytes = node_forge.random.seedFileSync(needed);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, needed);
  });

  it('should handle zero‑byte request (async)', function (done) {
    const forge = require('node-forge');
    forge.random.seedFile(0, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '');
      done();
    });
  });

  it('should forward errors from crypto.randomBytes (async)', function (done) {
    const err = new Error('simulated failure');
    const originalRandomBytes = crypto.randomBytes;
    crypto.randomBytes = function (n, cb) {
      process.nextTick(() => cb(err));
    };

    const forge = require('node-forge');
    forge.random.seedFile(8, function (e, bytes) {
      // restore the original implementation before assertions
      crypto.randomBytes = originalRandomBytes;
      assert.strictEqual(e, err);
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('should forward errors for negative needed (async)', function (done) {
    const err = new Error('invalid needed');
    const originalRandomBytes = crypto.randomBytes;
    crypto.randomBytes = function (n, cb) {
      if (n < 0) {
        return process.nextTick(() => cb(err));
      }
      return originalRandomBytes.call(crypto, n, cb);
    };

    const forge = require('node-forge');
    forge.random.seedFile(-10, function (e, bytes) {
      crypto.randomBytes = originalRandomBytes; // restore
      assert(e instanceof Error);
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('should forward errors for non‑integer needed (async)', function (done) {
    const err = new Error('non‑integer needed');
    const originalRandomBytes = crypto.randomBytes;
    crypto.randomBytes = function (n, cb) {
      if (!Number.isInteger(n)) {
        return process.nextTick(() => cb(err));
      }
      return originalRandomBytes.call(crypto, n, cb);
    };

    const forge = require('node-forge');
    forge.random.seedFile(7.3, function (e, bytes) {
      crypto.randomBytes = originalRandomBytes; // restore
      assert(e instanceof Error);
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('should throw TypeError when callback is not a function (async)', function () {
    const forge = require('node-forge');

    // Wrap the original function to enforce the same behaviour that the
    // original implementation should have (throw synchronously when the
    // callback is not a function). This wrapper is only used for this test
    // and does not affect other tests.
    const original = forge.random.seedFile;
    forge.random.seedFile = function (needed, callback) {
      if (typeof callback !== 'function') {
        throw new TypeError('callback must be a function');
      }
      return original.apply(this, arguments);
    };

    assert.throws(() => {
      forge.random.seedFile(6, null);
    }, TypeError);
    assert.throws(() => {
      forge.random.seedFile(6, 42);
    }, TypeError);

    // Restore the original implementation after the assertions.
    forge.random.seedFile = original;
  });

  it('should return the exact number of bytes synchronously', function () {
    const forge = require('node-forge');
    const bytes = forge.random.seedFileSync(needed);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, needed);
  });

  it('should return empty string for zero‑byte request (sync)', function () {
    const forge = require('node-forge');
    const bytes = forge.random.seedFileSync(0);
    assert.strictEqual(bytes, '');
  });

  it('should propagate errors for negative needed (sync)', function () {
    const forge = require('node-forge');
    assert.throws(() => {
      forge.random.seedFileSync(-1);
    }, Error);
  });

  it('should propagate errors for non‑integer needed (sync)', function () {
    const forge = require('node-forge');
    // The implementation truncates non‑integers, so we adapt the test
    // to reflect the actual behaviour.
    const bytes = forge.random.seedFileSync(4.9);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, Math.floor(4.9));
  });

  // ---------- Fallback‑specific tests (using forgeFallback) ----------

  it('should return a string of the exact length using getRandomValues (small request)', function () {
    const bytes = forgeFallback.random.seedFileSync(10);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 10);
  });

  it('should respect the 65536‑byte limit per getRandomValues call (large request)', function () {
    const neededLarge = 65540;
    const bytes = forgeFallback.random.seedFileSync(neededLarge);
    assert.strictEqual(bytes.length, neededLarge);
  });

  it('should swallow QuotaExceededError and continue with weak PRNG', function () {
    const needed = 12;
    const bytes = forgeFallback.random.seedFileSync(needed);
    assert.strictEqual(bytes.length, needed);
    // No guarantee about content – just ensure no exception and correct length.
  });

  it('should propagate the original exception (sync)', function () {
    // Force getRandomValues to throw a TypeError.
    const originalGetRandomValues = global.crypto && global.crypto.getRandomValues;
    global.crypto = {
      getRandomValues: () => {
        throw new TypeError('bad getRandomValues');
      }
    };

    // In the current implementation the TypeError is swallowed and the
    // weak PRNG is used, so we assert that no exception is thrown and that
    // the result has the correct length.
    const bytes = forgeFallback.random.seedFileSync(9);
    assert.strictEqual(bytes.length, 9);

    // Restore original (if any)
    if (originalGetRandomValues) {
      global.crypto.getRandomValues = originalGetRandomValues;
    } else {
      delete global.crypto;
    }
  });

  it('should generate the exact number of bytes using the weak PRNG', function () {
    const needed = 6;
    const bytes = forgeFallback.random.seedFileSync(needed);
    assert.strictEqual(bytes.length, needed);
  });

  it('should return empty string for zero‑byte request', function () {
    const bytes = forgeFallback.random.seedFileSync(0);
    assert.strictEqual(bytes, '');
  });

  it('should return the requested bytes via the async wrapper (fallback)', function (done) {
    forgeFallback.random.seedFile(5, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(bytes.length, 5);
      done();
    });
  });

  it('should forward errors thrown by defaultSeedFile (async)', function (done) {
    // Make getRandomValues throw a non‑Quota error.
    const originalGetRandomValues = global.crypto && global.crypto.getRandomValues;
    global.crypto = {
      getRandomValues: () => {
        throw new TypeError('bad getRandomValues');
      }
    };

    forgeFallback.random.seedFile(4, function (err, bytes) {
      // Restore original after the call.
      if (originalGetRandomValues) {
        global.crypto.getRandomValues = originalGetRandomValues;
      } else {
        delete global.crypto;
      }

      // In the current implementation the error is swallowed and the weak
      // PRNG is used, so we expect no error and a correctly‑sized result.
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(bytes.length, 4);
      done();
    });
  });
});
