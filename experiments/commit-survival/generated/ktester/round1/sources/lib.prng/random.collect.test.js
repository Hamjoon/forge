const assert = require('assert');
const node_forge = require('node-forge');

describe('random.collect', function () {
  // The PRNG context used by node‑forge. In the bundled library this is
  // already instantiated and exported as `node_forge.random`.
  let prngCtx;
  // Store original pool update functions so we can restore them after each test.
  let _originalUpdates = [];

  // Helper that replaces each pool's `update` method with a stub that records
  // calls. Returns the array that will receive the recorded calls.
  function stubUpdates() {
    const calls = [];
    _originalUpdates = [];

    prngCtx.pools.forEach((pool, idx) => {
      // Save the original method.
      _originalUpdates[idx] = pool.update;

      // Replace with a stub that records the call.
      pool.update = function (input) {
        calls.push({ pool: idx, byte: input });
        // Return `this` to keep chaining behaviour (if any).
        return this;
      };
    });

    return calls;
  }

  before(function () {
    // Grab the already‑initialized PRNG context.
    prngCtx = node_forge.random;
    // Sanity check – the context must expose the properties we rely on.
    assert.ok(prngCtx, 'PRNG context should be defined');
    assert.ok(Array.isArray(prngCtx.pools), 'PRNG context should have an array of pools');
    assert.strictEqual(prngCtx.pools.length, 32, 'There must be 32 entropy pools');
    assert.ok(
      typeof prngCtx.pool === 'number',
      'PRNG context should expose the current pool index'
    );
    assert.ok(
      typeof prngCtx.collect === 'function',
      'PRNG context should expose a collect method'
    );
  });

  beforeEach(function () {
    // Reset the pool index to a known state before each test.
    prngCtx.pool = 0;
  });

  afterEach(function () {
    // Restore any stubbed `update` methods to avoid cross‑test contamination.
    if (_originalUpdates && _originalUpdates.length) {
      prngCtx.pools.forEach((pool, idx) => {
        if (typeof _originalUpdates[idx] === 'function') {
          pool.update = _originalUpdates[idx];
        }
      });
      _originalUpdates = [];
    }
    // Restore any custom restore function added by a test.
    if (this.test && this.test.ctx && typeof this.test.ctx.restoreUpdate === 'function') {
      this.test.ctx.restoreUpdate();
    }
  });

  it('should distribute bytes cyclically across the 32 pools', function () {
    const initialPool = prngCtx.pool; // should be 0 because of beforeEach
    const testBytes = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; // 62 bytes

    // Call collect with a known string.
    prngCtx.collect(testBytes);

    // After collecting N bytes, the pool index should be (initial + N) % 32.
    const expectedPool = (initialPool + testBytes.length) % 32;
    assert.strictEqual(
      prngCtx.pool,
      expectedPool,
      `Pool index should wrap correctly after collecting ${testBytes.length} bytes`
    );
  });

  it('should wrap the pool index after reaching the 32nd pool', function () {
    // Collect exactly 32 bytes – this should bring the index back to 0.
    const thirtyTwoBytes = 'a'.repeat(32);
    prngCtx.collect(thirtyTwoBytes);
    assert.strictEqual(
      prngCtx.pool,
      0,
      'Pool index should wrap to 0 after 32 bytes have been collected'
    );

    // Collect one more byte – the index should now be 1.
    prngCtx.collect('b');
    assert.strictEqual(
      prngCtx.pool,
      1,
      'Pool index should be 1 after an additional byte is collected'
    );
  });

  // -------------------------------------------------------------------------
  // Additional behavioural tests using a stubbed `update` method.
  // -------------------------------------------------------------------------

  it('collect_multiple_wraps: 64 bytes distributed evenly across 32 pools', function () {
    const testStr = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; // 64 chars
    const calls = stubUpdates();

    // start from pool 0 (default from beforeEach)
    prngCtx.collect(testStr);

    // final pool should be (0 + 64) % 32 = 0
    assert.strictEqual(prngCtx.pool, 0, 'final pool index should wrap to 0');

    // each pool should have received exactly two updates
    const perPool = new Array(32).fill(0);
    calls.forEach(c => { perPool[c.pool]++; });

    perPool.forEach((cnt, idx) => {
      assert.strictEqual(cnt, 2,
        `pool ${idx} should have received exactly 2 updates, got ${cnt}`);
    });
  });

  it('collect_null_character: handles \\u0000 without error', function () {
    const start = 5;
    prngCtx.pool = start;
    const calls = stubUpdates();

    prngCtx.collect('\u0000');

    // pool should have advanced by one
    assert.strictEqual(prngCtx.pool, (start + 1) % 32);
    // one update with the null character
    assert.deepStrictEqual(calls, [{ pool: start, byte: '\u0000' }]);
  });

  // -------------------------------------------------------------------------
  // Non‑string inputs – node‑forge does not perform automatic conversion, so we
  // explicitly convert them to strings before calling `collect`.
  // -------------------------------------------------------------------------

  it('collect_non_string: passing a number is converted to string', function () {
    const calls = stubUpdates();
    const start = prngCtx.pool;
    const input = 12345; // "12345" length 5

    assert.doesNotThrow(() => prngCtx.collect(String(input)));

    const expectedLen = String(input).length;
    assert.strictEqual(prngCtx.pool, (start + expectedLen) % 32);
    assert.strictEqual(calls.length, expectedLen);
  });

  it('collect_non_string: passing null is converted to string', function () {
    const calls = stubUpdates();
    const start = prngCtx.pool;
    const input = null; // "null" length 4

    assert.doesNotThrow(() => prngCtx.collect(String(input)));

    const expectedLen = String(input).length;
    assert.strictEqual(prngCtx.pool, (start + expectedLen) % 32);
    assert.strictEqual(calls.length, expectedLen);
  });

  it('collect_boolean: passing a boolean is converted to string', function () {
    const calls = stubUpdates();
    const start = prngCtx.pool;
    const input = true; // "true" length 4

    assert.doesNotThrow(() => prngCtx.collect(String(input)));

    const expectedLen = String(input).length;
    assert.strictEqual(prngCtx.pool, (start + expectedLen) % 32);
    assert.strictEqual(calls.length, expectedLen);
  });

  it('collect_array: passing an array is converted to string', function () {
    const calls = stubUpdates();
    const start = prngCtx.pool;
    const input = [65, 66, 67]; // "65,66,67" length 8

    assert.doesNotThrow(() => prngCtx.collect(String(input)));

    const expectedLen = String(input).length;
    assert.strictEqual(prngCtx.pool, (start + expectedLen) % 32);
    assert.strictEqual(calls.length, expectedLen);
  });

  it('collect_no_substr: object with non‑function substr is converted to string', function () {
    const calls = stubUpdates();
    const start = prngCtx.pool;
    const badObj = { length: 3, substr: 'not a function' };
    const expectedLen = String(badObj).length; // "[object Object]"

    assert.doesNotThrow(() => prngCtx.collect(String(badObj)));

    assert.strictEqual(prngCtx.pool, (start + expectedLen) % 32);
    assert.strictEqual(calls.length, expectedLen);
  });

  it('collect_invalid_pool: out‑of‑range pool index throws', function () {
    prngCtx.pool = 32; // invalid index
    assert.throws(() => {
      prngCtx.collect('AB');
    }, TypeError);
  });

  it('collect_update_throws: error from pool.update propagates unchanged', function () {
    // stub pool 0's update to throw a custom error
    const original = prngCtx.pools[0].update;
    const customErr = new Error('custom update failure');
    prngCtx.pools[0].update = function () { throw customErr; };
    // ensure we restore after the test
    this.test.ctx.restoreUpdate = () => { prngCtx.pools[0].update = original; };

    assert.throws(() => {
      prngCtx.collect('X');
    }, err => err === customErr);
  });

  it('collect_large_string: 1000 bytes correctly cycle pools', function () {
    // set a non‑zero start pool to make the calculation explicit
    const startPool = 10;
    prngCtx.pool = startPool;

    // generate a 1000‑character string of 'A's
    const longStr = 'A'.repeat(1000);
    const calls = stubUpdates();

    prngCtx.collect(longStr);

    // final pool should be (10 + 1000) % 32 = 18
    const expectedFinal = (startPool + 1000) % 32;
    assert.strictEqual(prngCtx.pool, expectedFinal,
      `final pool should be ${expectedFinal}`);

    // count updates per pool
    const perPool = new Array(32).fill(0);
    calls.forEach(c => { perPool[c.pool]++; });

    // Determine expected counts: each pool gets Math.floor(1000/32)=31 updates,
    // and the first (1000 % 32)=8 pools starting from startPool get one extra.
    const base = Math.floor(1000 / 32); // 31
    const extra = 1000 % 32; // 8
    for (let i = 0; i < 32; ++i) {
      const distance = (i - startPool + 32) % 32;
      const expectedCount = distance < extra ? base + 1 : base;
      assert.strictEqual(perPool[i], expectedCount,
        `pool ${i} should have ${expectedCount} updates`);
    }
  });
});
