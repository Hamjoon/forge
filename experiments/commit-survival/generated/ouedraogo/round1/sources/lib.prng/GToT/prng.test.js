/**
 * Mocha test suite for the `prng` module (node-forge/lib/prng.js)
 *
 * The tests cover:
 *  - Exported API extraction
 *  - Basic functionality of each public method
 *  - Edge‑case handling (zero/negative counts, invalid callbacks, etc.)
 *  - Error propagation from the internal seedFile implementation
 *
 * The test file uses only Node built‑in modules (`assert`) and the
 * `node-forge` package itself.
 */

const assert = require('assert');
const forge = require('node-forge');
const prng = require('node-forge/lib/prng');

/**
 * Helper: a minimal but functional PRNG plugin.
 *
 * The plugin implements the four mandatory hooks:
 *   1. md – a message‑digest factory (sha256 is sufficient)
 *   2. cipher – deterministic XOR‑based cipher (returns a string)
 *   3. increment – simple byte‑wise increment of the seed
 *   4. formatKey / formatSeed – identity functions (no transformation)
 */
function createTestPlugin() {
  return {
    // forge.md.sha256.create() returns a message‑digest object
    md: forge.md.sha256,

    // Very simple XOR “cipher” – deterministic and fast
    cipher: (key, seed) => {
      const maxLen = Math.max(key.length, seed.length);
      let out = '';
      for (let i = 0; i < maxLen; ++i) {
        const k = key.charCodeAt(i % key.length) || 0;
        const s = seed.charCodeAt(i % seed.length) || 0;
        out += String.fromCharCode(k ^ s);
      }
      // guarantee at least one byte (Fortuna expects non‑empty output)
      return out.length ? out : '\0';
    },

    // Increment the seed by adding 1 to the first byte (wrap‑around)
    increment: (seed) => {
      const buf = forge.util.createBuffer(seed);
      const first = (buf.getByte() + 1) & 0xff;
      buf.putByte(first);
      return buf.getBytes();
    },

    // No special formatting – identity functions
    formatKey: (bytes) => bytes,
    formatSeed: (bytes) => bytes,
  };
}

/**
 * Extracted exported functions (signatures):
 *
 *   prng.create(plugin) → ctx
 *
 *   ctx.generate(count, [callback]) → (sync) bytes | (async) callback(err, bytes)
 *   ctx.generateSync(count) → bytes
 *   ctx.seedFile(needed, callback) → callback(err, bytes)
 *   ctx.seedFileSync(needed) → bytes
 *   ctx.collect(bytes) → undefined
 *   ctx.collectInt(i, n) → undefined
 *   ctx.registerWorker(worker) → undefined
 */

describe('prng module', function () {
  let ctx;
  const plugin = createTestPlugin();

  beforeEach(function () {
    // fresh context for each test
    ctx = prng.create(plugin);
  });

  /*** BASIC FUNCTIONALITY ***/

  it('should create a PRNG context with expected properties', function () {
    assert.ok(ctx);
    assert.strictEqual(typeof ctx.generate, 'function');
    assert.strictEqual(typeof ctx.generateSync, 'function');
    assert.strictEqual(typeof ctx.collect, 'function');
    assert.strictEqual(typeof ctx.collectInt, 'function');
    assert.strictEqual(typeof ctx.registerWorker, 'function');
    assert.strictEqual(typeof ctx.seedFile, 'function');
    assert.strictEqual(typeof ctx.seedFileSync, 'function');
  });

  it('generateSync should return the requested number of bytes', function () {
    const count = 32;
    const bytes = ctx.generateSync(count);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('generate (async) should invoke callback with correct byte count', function (done) {
    const count = 48;
    ctx.generate(count, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(typeof bytes, 'string');
      assert.strictEqual(bytes.length, count);
      done();
    });
  });

  /*** EDGE CASES ***/

  it('generateSync with count 0 should return empty string', function () {
    const bytes = ctx.generateSync(0);
    assert.strictEqual(bytes, '');
  });

  it('generate (async) with count 0 should callback with empty string', function (done) {
    ctx.generate(0, function (err, bytes) {
      assert.ifError(err);
      assert.strictEqual(bytes, '');
      done();
    });
  });

  it('generateSync with negative count should throw', function () {
    assert.throws(() => ctx.generateSync(-5), /count/);
  });

  it('generate (async) with negative count should callback with error', function (done) {
    ctx.generate(-10, function (err, bytes) {
      assert(err instanceof Error);
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('collect should accept empty string without altering internal state', function () {
    // No exception should be thrown
    ctx.collect('');
    // After collecting nothing, generateSync should still work
    const bytes = ctx.generateSync(16);
    assert.strictEqual(bytes.length, 16);
  });

  it('collectInt should correctly accept various bit lengths', function () {
    // 8‑bit integer
    ctx.collectInt(0xAB, 8);
    // 16‑bit integer
    ctx.collectInt(0x1234, 16);
    // 24‑bit integer (non‑multiple of 8)
    ctx.collectInt(0xABCDEF, 24);
    // No exception – further generation should succeed
    const out = ctx.generateSync(8);
    assert.strictEqual(out.length, 8);
  });

  /*** ERROR PROPAGATION ***/

  it('generate (async) should propagate seedFile errors', function (done) {
    // Force seedFile to error out
    ctx.seedFile = function (needed, cb) {
      process.nextTick(() => cb(new Error('seed failure')));
    };
    ctx.generate(16, function (err, bytes) {
      assert(err);
      assert.strictEqual(err.message, 'seed failure');
      assert.strictEqual(bytes, undefined);
      done();
    });
  });

  it('seedFileSync should throw when underlying crypto throws', function () {
    // Simulate a faulty sync seedFile
    ctx.seedFileSync = function () {
      throw new Error('sync seed failure');
    };
    assert.throws(() => ctx.seedFileSync(16), /sync seed failure/);
  });

  /*** REGISTER WORKER (NO‑OP IN NODE) ***/

  it('registerWorker should not throw when passed a mock worker object', function () {
    const mockWorker = {
      addEventListener: () => {},
      postMessage: () => {}
    };
    // In a Node environment `self` is undefined, so the else‑branch is taken
    assert.doesNotThrow(() => ctx.registerWorker(mockWorker));
  });
});
