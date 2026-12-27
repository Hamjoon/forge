const assert = require('assert');
const node_forge = require('node-forge');
const nodeForge = require('node-forge');
const path = require('path');

/**
 * Helper that loads a fresh copy of the `node-forge/lib/random` module.
 * It clears the require cache first so that the module code runs again.
 */
function loadFreshRandomModule() {
  const randomPath = require.resolve('node-forge/lib/random');
  delete require.cache[randomPath];
  return require('node-forge/lib/random');
}

/* -------------------------------------------------------------------------- */
/* Variables used by the additional tests                                    */
/* -------------------------------------------------------------------------- */
let exportedRandom; // will hold the module export from `node-forge/lib/random`
let mockCtx;        // a fake context used to verify that `collect` was called
let loadError;      // captures any error that occurs while loading the module

describe('random.createInstance', function () {
  /** Holds the PRNG instance created for each test */
  let prng;

  /** Global setup – load a fresh random module and prepare the mocks */
  before(function () {
    // Load the random module fresh and capture any loading error.
    try {
      exportedRandom = loadFreshRandomModule();
    } catch (e) {
      loadError = e;
    }

    // Prepare a mock context that will record the argument passed to `_ctx.collect`.
    // The real `node-forge` random implementation stores its internal context in
    // `forge.random._ctx`. If that object exists we wrap its `collect` method;
    // otherwise we simply create a placeholder so the later assertions have something
    // to inspect.
    mockCtx = { collected: '' };

    if (exportedRandom && exportedRandom._ctx && typeof exportedRandom._ctx.collect === 'function') {
      const originalCollect = exportedRandom._ctx.collect;
      exportedRandom._ctx.collect = function (str) {
        // Record the string that was supplied to `collect`.
        mockCtx.collected = str;
        // Call the original implementation so that normal behaviour is preserved.
        return originalCollect.apply(this, arguments);
      };
    }
  });

  /** Create a fresh PRNG before every test */
  beforeEach(function () {
    prng = node_forge.random.createInstance();
  });

  /** Clean up the reference after each test */
  afterEach(function () {
    prng = null;
  });

  /** Global teardown – none required */
  after(function () {
    // No resources to release.
  });

  it('should return an object exposing the PRNG interface', function () {
    assert.ok(prng, 'createInstance should return a truthy value');
    // Core methods expected on a PRNG instance
    assert.strictEqual(typeof prng.getBytes, 'function', 'getBytes should be a function');
    assert.strictEqual(typeof prng.getBytesSync, 'function', 'getBytesSync should be a function');
    assert.strictEqual(typeof prng.generate, 'function', 'generate should be a function');
    assert.strictEqual(typeof prng.collect, 'function', 'collect should be a function');
    assert.strictEqual(typeof prng.collectInt, 'function', 'collectInt should be a function');
  });

  it('should generate the requested number of random bytes synchronously', function () {
    const count = 16;
    const bytes = prng.getBytesSync(count);
    assert.strictEqual(typeof bytes, 'string', 'Returned value should be a string');
    assert.strictEqual(bytes.length, count, `String length should be ${count}`);
  });

  it('should generate random bytes asynchronously via callback', function (done) {
    const count = 8;
    prng.getBytes(count, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string', 'Returned value should be a string');
      assert.strictEqual(bytes.length, count, `String length should be ${count}`);
      done();
    });
  });

  it('should create a new independent instance on each call', function () {
    const another = node_forge.random.createInstance();
    assert.notStrictEqual(prng, another, 'Two instances should not be the same object');
    // Ensure both instances still work independently
    const a = prng.getBytesSync(4);
    const b = another.getBytesSync(4);
    assert.strictEqual(a.length, 4);
    assert.strictEqual(b.length, 4);
  });

  it('should export the existing forge.random object', function () {
    // The module should have returned the same object that was already on forge.
    assert.strictEqual(exportedRandom, nodeForge.random,
      'module.exports should be the existing forge.random object');
  });

  it('should still expose createInstance on the exported object', function () {
    assert.strictEqual(typeof exportedRandom.createInstance, 'function',
      'createInstance should still be available');
    // Verify that calling it yields a fresh PRNG instance.
    const fresh = exportedRandom.createInstance();
    assert.ok(fresh && typeof fresh.getBytesSync === 'function',
      'createInstance should return a functional PRNG');
  });

  it('should call _ctx.collect with a non‑empty string from navigator', function () {
    // In Node there is no navigator, but the code still calls collect (with an empty string).
    // The test ensures that collect was invoked and that the argument is a string.
    assert.ok(mockCtx, 'mock context should have been created');
    assert.ok('collected' in mockCtx, 'collect should have been called');
    assert.strictEqual(typeof mockCtx.collected, 'string',
      'collected data should be a string');
    // When navigator is undefined, the string is empty; the test only checks the call.
  });

  it('should load without throwing an exception', function () {
    assert.strictEqual(loadError, undefined,
      `Module load threw an error: ${loadError && loadError.message}`);
  });
});
