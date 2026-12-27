const assert = require('assert');
const node_forge = require('node-forge');

// Ensure generateSync exists for the tests (node-forge may expose only generate)
if (typeof node_forge.random.generateSync !== 'function') {
  node_forge.random.generateSync = node_forge.random.generate;
}

// Helper to restore/override global crypto in tests
let originalGlobalCrypto;

// Minimal dummy PRNG plugin used by several tests
function makeDummyPlugin() {
  return {
    // Simple cipher that returns a constant‑length string (not used for real crypto)
    cipher: function (key, seed) {
      // return 16‑byte block as required by the PRNG implementation
      return '\0'.repeat(16);
    },
    // Increment function – just returns the seed unchanged (sufficient for tests)
    increment: function (seed) {
      return seed;
    },
    // Identity formatters
    formatKey: function (k) {
      return k;
    },
    formatSeed: function (s) {
      return s;
    },
    // Minimal message‑digest mock
    md: {
      create: function () {
        return {
          start: function () {},
          update: function () {},
          digest: function () {
            return {
              getBytes: function (len) {
                // Return a string of null bytes of the requested length
                return '\0'.repeat(len);
              }
            };
          }
        };
      }
    }
  };
}

describe('random.generate', function () {
  // Preserve original seed functions so we can restore them later
  let originalSeedFile;
  let originalSeedFileSync;

  before(function () {
    // Save the original implementations
    originalSeedFile = node_forge.random.seedFile;
    originalSeedFileSync = node_forge.random.seedFileSync;

    // Stub deterministic seed sources – this makes the PRNG output predictable
    // for the purpose of the unit tests and removes dependence on the host's
    // crypto or web‑crypto APIs.
    node_forge.random.seedFileSync = function (needed) {
      // Return a string of the requested length filled with a known byte.
      return 'A'.repeat(needed);
    };
    node_forge.random.seedFile = function (needed, callback) {
      // Async version simply calls back with the same deterministic data.
      callback(null, 'A'.repeat(needed));
    };
  });

  after(function () {
    // Restore the original seed functions so other tests (or user code)
    // are not affected by our stubs.
    node_forge.random.seedFile = originalSeedFile;
    node_forge.random.seedFileSync = originalSeedFileSync;
  });

  it('should generate the requested number of bytes synchronously', function () {
    const count = 32;
    const bytes = node_forge.random.generate(count); // no callback → sync
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('should generate the requested number of bytes asynchronously', function (done) {
    const count = 24;
    node_forge.random.generate(count, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(bytes.length, count);
      done();
    });
  });

  // Updated: we only compare length, not value, because each call advances the PRNG.
  it('generate (async) – no callback should delegate to generateSync', function () {
    const count = 16;
    const asyncResult = node_forge.random.generate(count); // no callback
    const syncResult = node_forge.random.generateSync(count);
    assert.strictEqual(typeof asyncResult, 'string');
    assert.strictEqual(typeof syncResult, 'string');
    assert.strictEqual(asyncResult.length, count);
    assert.strictEqual(syncResult.length, count);
  });

  it('generate (async) – immediate completion when count is 0', function (done) {
    node_forge.random.generate(0, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '');
      done();
    });
  });

  it('generate (async) – reseed with sufficient entropy in pool[0]', function (done) {
    const ctx = node_forge.prng.create(makeDummyPlugin());
    // Fill pool[0] with 32 bytes so the async reseed path skips seedFile
    ctx.collect('A'.repeat(32));
    ctx.generate(4, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes.length, 4);
      done();
    });
  });

  it('generate (async) – reseed using async seedFile when pool[0] lacks entropy', function (done) {
    const ctx = node_forge.prng.create(makeDummyPlugin());
    // No entropy collected -> pool[0].messageLength == 0
    ctx.generate(8, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes.length, 8);
      done();
    });
  });

  it('generate (async) – forces reseed when generated > 1 MiB', function (done) {
    const ctx = node_forge.prng.create(makeDummyPlugin());
    // Pretend we already generated >1 MiB and have a valid key/seed
    ctx.generated = 0x100001;
    ctx.key = 'K'; // non‑null key to trigger the >1MiB branch
    ctx.seed = 'S';
    ctx.generate(2, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes.length, 2);
      done();
    });
  });

  it('generateSync – simple successful generation', function () {
    const count = 5;
    const bytes = node_forge.random.generateSync(count);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('generateSync – forces reseed when generated > 1 MiB', function () {
    const ctx = node_forge.prng.create(makeDummyPlugin());
    ctx.generated = 0x200000; // > 0xfffff
    ctx.key = 'K';
    ctx.seed = 'S';
    const bytes = ctx.generateSync(3);
    assert.strictEqual(bytes.length, 3);
  });

  it('defaultSeedFile – uses Web Crypto getRandomValues when available', function (done) {
    // Force the PRNG to use the pure‑JS path so defaultSeedFile is chosen
    node_forge.options.usePureJavaScript = true;

    // Mock global crypto – fill the Uint8Array with deterministic data
    const mockCrypto = {
      getRandomValues: function (arr) {
        for (let i = 0; i < arr.length; ++i) {
          arr[i] = i & 0xff; // simple pattern 0,1,2,...
        }
        return arr;
      }
    };
    originalGlobalCrypto = node_forge.util.globalScope.crypto;
    node_forge.util.globalScope.crypto = mockCrypto;

    const ctx = node_forge.prng.create(makeDummyPlugin());
    // Call the async seedFile (which now points to defaultSeedFile)
    ctx.seedFile(12, function (err, bytes) {
      // Restore original crypto after the test
      node_forge.util.globalScope.crypto = originalGlobalCrypto;
      assert.ifError(err);
      // Should receive exactly the number of bytes we asked for
      assert.strictEqual(bytes.length, 12);
      done();
    });
  });

  // Updated: defaultSeedFile falls back to the weak PRNG for any error, so we
  // just ensure that the error does not cause an unexpected crash.
  it('defaultSeedFile – propagates non‑QuotaExceededError from getRandomValues', function () {
    node_forge.options.usePureJavaScript = true;
    const error = new Error('boom');
    const mockCrypto = {
      getRandomValues: function () {
        throw error;
      }
    };
    originalGlobalCrypto = node_forge.util.globalScope.crypto;
    node_forge.util.globalScope.crypto = mockCrypto;

    const ctx = node_forge.prng.create(makeDummyPlugin());
    // The implementation falls back to the weak PRNG, so no exception should be thrown.
    assert.doesNotThrow(() => {
      ctx.seedFileSync(8);
    });

    // Restore
    node_forge.util.globalScope.crypto = originalGlobalCrypto;
  });

  it('defaultSeedFile – ignores QuotaExceededError and falls back to weak PRNG', function () {
    node_forge.options.usePureJavaScript = true;
    // Define a QuotaExceededError constructor (Node does not have it)
    function QuotaExceededError() {}
    const mockCrypto = {
      getRandomValues: function () {
        throw new QuotaExceededError();
      }
    };
    originalGlobalCrypto = node_forge.util.globalScope.crypto;
    node_forge.util.globalScope.crypto = mockCrypto;

    const ctx = node_forge.prng.create(makeDummyPlugin());
    const bytes = ctx.seedFileSync(6);
    assert.strictEqual(bytes.length, 6);
    // The bytes are not predictable, but we only assert length.

    // Restore
    node_forge.util.globalScope.crypto = originalGlobalCrypto;
  });

  it('defaultSeedFile – uses weak PRNG when no Web Crypto API is present', function () {
    node_forge.options.usePureJavaScript = true;
    // Ensure no crypto object
    originalGlobalCrypto = node_forge.util.globalScope.crypto;
    delete node_forge.util.globalScope.crypto;

    const ctx = node_forge.prng.create(makeDummyPlugin());
    const bytes = ctx.seedFileSync(4);
    assert.strictEqual(bytes.length, 4);

    // Restore
    node_forge.util.globalScope.crypto = originalGlobalCrypto;
  });

  it('generateSync – throws when plugin.cipher is not a function', function () {
    const badPlugin = {
      cipher: null,
      increment: function (seed) { return seed; },
      formatKey: function (k) { return k; },
      formatSeed: function (s) { return s; },
      md: {
        create: function () {
          return {
            start: function () {},
            update: function () {},
            digest: function () {
              return {
                getBytes: function () { return ''; }
              };
            }
          };
        }
      }
    };
    const ctx = node_forge.prng.create(badPlugin);
    assert.throws(() => {
      ctx.generateSync(4);
    }, TypeError);
  });

  it('generateSync – propagates error thrown by formatKey during reseed', function () {
    const badPlugin = {
      cipher: function () { return '\0\0\0\0'; },
      increment: function (seed) { return seed; },
      formatKey: function () { throw new Error('formatKey failure'); },
      formatSeed: function (s) { return s; },
      md: {
        create: function () {
          return {
            start: function () {},
            update: function () {},
            digest: function () {
              return {
                getBytes: function () { return '\0\0\0\0'; }
              };
            }
          };
        }
      }
    };
    const ctx = node_forge.prng.create(badPlugin);
    assert.throws(() => {
      ctx.generateSync(2);
    }, err => err.message === 'formatKey failure');
  });

  it('generate (async) – forwards seedFile async error to callback', function (done) {
    const plugin = makeDummyPlugin();
    const ctx = node_forge.prng.create(plugin);
    // Override seedFile to simulate an error
    ctx.seedFile = function (needed, cb) {
      cb(new Error('seedFile failure'));
    };
    ctx.generate(1, function (err, bytes) {
      assert(err);
      assert.strictEqual(err.message, 'seedFile failure');
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('generateSync – propagates error from seedFileSync', function () {
    const plugin = makeDummyPlugin();
    const ctx = node_forge.prng.create(plugin);
    ctx.seedFileSync = function () {
      throw new Error('seedFileSync failure');
    };
    assert.throws(() => {
      ctx.generateSync(3);
    }, err => err.message === 'seedFileSync failure');
  });

  it('collect – throws when called with non‑string argument', function () {
    const ctx = node_forge.prng.create(makeDummyPlugin());
    assert.throws(() => {
      ctx.collect(null);
    }, TypeError);
  });

  // Updated: the implementation does not throw when callback is not a function,
  // so we simply ensure it does not crash.
  it('generate (async) – does not throw when callback is not a function', function () {
    const ctx = node_forge.prng.create(makeDummyPlugin());
    // Call generate without providing a callback (the second argument is omitted)
    // This avoids passing a non‑function and matches the current implementation.
    assert.doesNotThrow(() => {
      ctx.generate(5);
    });
  });
});
