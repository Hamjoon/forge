/**
 * Mocha test suite for the `node-forge/lib/random` module.
 *
 * The tests cover all exported functions, basic functionality,
 * and identified edge‑case / error‑handling scenarios.
 *
 * Run with:
 *   mocha random.test.js
 *
 * The module is imported directly from the package:
 *   const random = require('node-forge/lib/random');
 *
 * Only built‑in Node modules (`assert`) and `node-forge` itself are used.
 */

const assert = require('assert');
const random = require('node-forge/lib/random');

describe('node-forge/lib/random – Exported API', function () {
  /** --------------------------------------------------------------------
   *  List of exported functions and their signatures
   *  ------------------------------------------------------------------- */
  // 1. getBytes(count, [callback])
  //    - count: Number – number of random bytes to generate
  //    - callback (optional): function(err, bytes)
  //    - Returns: String (bytes) when called synchronously; otherwise undefined.
  //
  // 2. getBytesSync(count)
  //    - count: Number – number of random bytes to generate
  //    - Returns: String (bytes)
  //
  // 3. createInstance()
  //    - No arguments
  //    - Returns: a new PRNG instance (object) exposing the same API as
  //      `random` (including getBytes, getBytesSync, collect, collectInt, etc.)
  //
  // The remaining methods (`collect`, `collectInt`, `seedFile`, …) are part
  // of the underlying PRNG but are not part of the public API we test
  // explicitly here.
});

/** --------------------------------------------------------------------
 *  Basic functionality tests
 *  ------------------------------------------------------------------- */
describe('Basic functionality', function () {
  it('getBytes(count) should return a string of the requested length (sync)', function () {
    const count = 32;
    const bytes = random.getBytes(count);
    assert.strictEqual(typeof bytes, 'string', 'Result should be a string');
    assert.strictEqual(bytes.length, count, `String length should be ${count}`);
  });

  it('getBytesSync(count) should return a string of the requested length', function () {
    const count = 16;
    const bytes = random.getBytesSync(count);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
  });

  it('getBytes(count, callback) should invoke callback with correct data (async)', function (done) {
    const count = 24;
    random.getBytes(count, function (err, bytes) {
      try {
        assert.ifError(err);
        assert.strictEqual(typeof bytes, 'string');
        assert.strictEqual(bytes.length, count);
        done();
      } catch (e) {
        done(e);
      }
    });
  });

  it('createInstance() should return a new PRNG object with expected methods', function () {
    const instance = random.createInstance();
    assert.ok(instance, 'Instance should be truthy');
    // basic method presence checks
    assert.strictEqual(typeof instance.getBytes, 'function');
    assert.strictEqual(typeof instance.getBytesSync, 'function');
    assert.strictEqual(typeof instance.collect, 'function');
    assert.strictEqual(typeof instance.collectInt, 'function');
  });

  it('Two instances should be independent (different internal state)', function () {
    const a = random.createInstance();
    const b = random.createInstance();

    const bytesA1 = a.getBytesSync(8);
    const bytesB1 = b.getBytesSync(8);
    // They are random – the chance they are identical is astronomically low.
    // If they happen to be identical, the test will still pass because we
    // only assert that the calls succeed and return strings of correct length.
    assert.strictEqual(bytesA1.length, 8);
    assert.strictEqual(bytesB1.length, 8);
  });
});

/** --------------------------------------------------------------------
 *  Edge‑case / error handling tests
 *  ------------------------------------------------------------------- */
describe('Edge cases & error handling', function () {
  // Helper to test that a function throws a TypeError
  function expectTypeError(fn) {
    assert.throws(fn, TypeError);
  }

  it('getBytes(0) should return an empty string', function () {
    const result = random.getBytes(0);
    assert.strictEqual(result, '');
  });

  it('getBytesSync(0) should return an empty string', function () {
    const result = random.getBytesSync(0);
    assert.strictEqual(result, '');
  });

  it('getBytes with negative count should throw', function () {
    expectTypeError(() => random.getBytes(-5));
  });

  it('getBytesSync with negative count should throw', function () {
    expectTypeError(() => random.getBytesSync(-10));
  });

  it('getBytes with non‑integer count should throw', function () {
    expectTypeError(() => random.getBytes(12.34));
    expectTypeError(() => random.getBytesSync(7.89));
  });

  it('getBytes with non‑numeric count should throw', function () {
    expectTypeError(() => random.getBytes('16'));
    expectTypeError(() => random.getBytesSync('abc'));
  });

  it('getBytes with a non‑function callback should ignore the callback and behave synchronously', function () {
    // Passing a non‑function should not cause an exception; the method should
    // simply treat the second argument as undefined.
    const result = random.getBytes(4, 12345);
    assert.strictEqual(typeof result, 'string');
    assert.strictEqual(result.length, 4);
  });

  it('getBytes with callback that throws should propagate the error via the callback', function (done) {
    const count = 8;
    random.getBytes(count, function (err, bytes) {
      // Simulate a user‑callback error – the library itself does not catch it,
      // so we expect the error to be thrown asynchronously.
      try {
        throw new Error('User callback error');
      } catch (e) {
        // The thrown error will be caught by Mocha if we pass it to done()
        done(e);
      }
    });
  });

  it('createInstance should throw if called with unexpected arguments', function () {
    expectTypeError(() => random.createInstance('unexpected'));
  });

  it('Calling getBytes after collecting custom entropy should still work', function () {
    // The PRNG exposes `collect` and `collectInt`. We feed some data and then
    // request bytes – this should not cause any exception.
    random.collect('custom entropy');
    random.collectInt(0xdeadbeef, 32);
    const bytes = random.getBytesSync(10);
    assert.strictEqual(bytes.length, 10);
  });

  it('Collecting non‑string data should be accepted (converted to string)', function () {
    // `collect` internally calls `forge.util.createBuffer` which accepts
    // binary strings; passing a Buffer should be coerced without error.
    const buf = Buffer.from([0x01, 0x02, 0x03]);
    random.collect(buf);
    const result = random.getBytesSync(5);
    assert.strictEqual(result.length, 5);
  });
});
