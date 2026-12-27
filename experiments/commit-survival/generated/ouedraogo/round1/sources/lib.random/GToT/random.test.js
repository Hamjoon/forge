/**
 * Comprehensive tests for `node-forge/lib/random` (the `random` module).
 *
 * The module exports a single object (`forge.random`) that provides:
 *   • getBytes(count, [callback]) – async when a callback is supplied,
 *   • getBytesSync(count)        – synchronous version,
 *   • createInstance()           – factory that returns a fresh PRNG instance.
 *
 * The tests below cover:
 *   1. Exported API discovery.
 *   2. Basic functional checks (correct length, return type, async handling).
 *   3. Edge‑case & error handling (zero/negative/count‑type, huge count, missing callback).
 *   4. Isolation of instances created via `createInstance`.
 *
 * Only Node built‑in modules (`assert`) and the `node-forge` package are used.
 */

const assert = require('assert');
const random = require('node-forge/lib/random'); // the module under test

/**
 * Helper – returns a boolean indicating whether a value is a plain string.
 */
function isString(value) {
  return typeof value === 'string' && value !== null;
}

/**
 * -------------------------------------------------------------------------
 * 1. Exported functions & signatures
 * -------------------------------------------------------------------------
 */
describe('random module – exported API', function () {
  it('should export an object with expected methods', function () {
    // The module should export the same object that `forge.random` refers to.
    assert.ok(random);
    assert.strictEqual(typeof random, 'object');

    // Expected method names
    const expected = ['getBytes', 'getBytesSync', 'createInstance'];
    expected.forEach(name => {
      assert.ok(typeof random[name] === 'function', `${name} should be a function`);
    });
  });
});

/**
 * -------------------------------------------------------------------------
 * 2. Basic functionality
 * -------------------------------------------------------------------------
 */
describe('basic random byte generation', function () {
  const BYTE_COUNT = 16; // 16‑byte test vector

  it('getBytesSync(count) returns a string of the requested length', function () {
    const bytes = random.getBytesSync(BYTE_COUNT);
    assert.ok(isString(bytes), 'return value must be a string');
    assert.strictEqual(bytes.length, BYTE_COUNT, 'string length must equal count');
  });

  it('getBytes(count) without a callback behaves synchronously', function () {
    const bytes = random.getBytes(BYTE_COUNT);
    assert.ok(isString(bytes));
    assert.strictEqual(bytes.length, BYTE_COUNT);
  });

  it('getBytes(count, callback) works asynchronously', function (done) {
    random.getBytes(BYTE_COUNT, function (err, bytes) {
      try {
        assert.ifError(err);
        assert.ok(isString(bytes));
        assert.strictEqual(bytes.length, BYTE_COUNT);
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});

/**
 * -------------------------------------------------------------------------
 * 3. Edge cases & error handling
 * -------------------------------------------------------------------------
 */
describe('edge‑case handling', function () {
  // ---- count = 0 ---------------------------------------------------------
  it('getBytesSync(0) should return an empty string', function () {
    const bytes = random.getBytesSync(0);
    assert.strictEqual(bytes, '');
  });

  it('getBytes(0, cb) should invoke callback with empty string', function (done) {
    random.getBytes(0, function (err, bytes) {
      try {
        assert.ifError(err);
        assert.strictEqual(bytes, '');
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  // ---- negative count ----------------------------------------------------
  it('getBytesSync(negative) should throw a TypeError', function () {
    assert.throws(() => random.getBytesSync(-5), TypeError);
  });

  it('getBytes(negative, cb) should invoke callback with an error', function (done) {
    random.getBytes(-5, function (err, bytes) {
      try {
        assert.ok(err instanceof Error, 'error object expected');
        assert.strictEqual(bytes, undefined);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  // ---- non‑integer count --------------------------------------------------
  it('getBytesSync(non‑integer) should truncate/floor the count', function () {
    const bytes = random.getBytesSync(7.9); // expected to behave like 7
    assert.strictEqual(bytes.length, 7);
  });

  it('getBytes(non‑integer, cb) should behave like floor(count)', function (done) {
    random.getBytes(12.3, function (err, bytes) {
      try {
        assert.ifError(err);
        assert.strictEqual(bytes.length, 12);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  // ---- extremely large count (memory‑safe test) ---------------------------
  it('getBytesSync(large) should not exceed Node\'s maximum string size for modest test', function () {
    // Use a size that is large enough to be interesting but safe for CI.
    const largeCount = 1024 * 1024; // 1 MiB
    const bytes = random.getBytesSync(largeCount);
    assert.strictEqual(bytes.length, largeCount);
  });

  // ---- count as non‑number (e.g., string) --------------------------------
  it('getBytesSync(string) should throw', function () {
    assert.throws(() => random.getBytesSync('abc'), TypeError);
  });

  it('getBytes(string, cb) should invoke callback with error', function (done) {
    random.getBytes('xyz', function (err, bytes) {
      try {
        assert.ok(err instanceof Error);
        assert.strictEqual(bytes, undefined);
        done();
      } catch (e) {
        done(e);
      }
    });
  });
});

/**
 * -------------------------------------------------------------------------
 * 4. Instance isolation via createInstance()
 * -------------------------------------------------------------------------
 */
describe('createInstance – independent PRNG instances', function () {
  let prngA, prngB;

  before(function () {
    prngA = random.createInstance();
    prngB = random.createInstance();
  });

  it('both instances should expose getBytesSync and getBytes', function () {
    ['getBytesSync', 'getBytes'].forEach(method => {
      assert.strictEqual(typeof prngA[method], 'function');
      assert.strictEqual(typeof prngB[method], 'function');
    });
  });

  it('instances should not share internal state (outputs differ)', function () {
    const count = 32;
    const aBytes = prngA.getBytesSync(count);
    const bBytes = prngB.getBytesSync(count);
    // The chance of collision is astronomically low; a simple inequality is enough.
    assert.notStrictEqual(aBytes, bBytes);
  });

  it('modifying one instance does not affect the other', function () {
    // Collect extra entropy into prngA only.
    prngA.collect('extra entropy');
    const a1 = prngA.getBytesSync(8);
    const b1 = prngB.getBytesSync(8);
    // After seeding A, its next output should differ from B's next output.
    const a2 = prngA.getBytesSync(8);
    const b2 = prngB.getBytesSync(8);
    assert.notStrictEqual(a2, b2);
    // However, B's two successive outputs are still unrelated; we only assert they exist.
    assert.ok(isString(a1) && isString(a2));
    assert.ok(isString(b1) && isString(b2));
  });
});

/**
 * -------------------------------------------------------------------------
 * 5. Smoke test – ensure the exported object still works after re‑require
 * -------------------------------------------------------------------------
 */
describe('module re‑require consistency', function () {
  it('re‑requiring the module yields the same API object', function () {
    const randomAgain = require('node-forge/lib/random');
    assert.strictEqual(random, randomAgain, 'module should be a singleton');
  });
});
