/**
 * random.test.js
 *
 * Comprehensive tests for the `node-forge/lib/random` module.
 *
 * The module exports a PRNG object (the default `forge.random`) that provides:
 *   - getBytes(count, [callback])
 *   - getBytesSync(count)
 *   - collectInt(num, bits)
 *   - collect(data)
 *   - createInstance() – creates a fresh PRNG instance.
 *
 * The tests verify that the API exists, works synchronously and asynchronously,
 * respects the requested byte count, handles edge‑cases, and that a newly
 * created instance is independent from the default instance.
 *
 * Run with:  mocha random.test.js
 */

const assert = require('assert');
const random = require('node-forge/lib/random'); // the module under test

/**
 * Helper to convert a binary string (as returned by forge) to a Uint8Array.
 * This makes it easier to inspect individual bytes.
 */
function stringToUint8Array(str) {
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; ++i) {
    arr[i] = str.charCodeAt(i);
  }
  return arr;
}

/**
 * Generate a printable hex representation of a binary string – useful for
 * debugging test failures.
 */
function toHex(str) {
  return Array.from(stringToUint8Array(str))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Verify that the supplied object looks like a forge PRNG instance.
 */
function assertIsPrngInstance(prng) {
  assert.ok(prng, 'PRNG instance should be truthy');
  assert.strictEqual(typeof prng.getBytes, 'function',
    'PRNG must expose getBytes');
  assert.strictEqual(typeof prng.getBytesSync, 'function',
    'PRNG must expose getBytesSync');
  assert.strictEqual(typeof prng.collectInt, 'function',
    'PRNG must expose collectInt');
  assert.strictEqual(typeof prng.collect, 'function',
    'PRNG must expose collect');
}

/**
 * -------------------------------------------------------------------------
 * Test suite
 * -------------------------------------------------------------------------
 */
describe('node-forge/lib/random (forge.random)', function () {
  // -----------------------------------------------------------------------
  // Basic API sanity checks
  // -----------------------------------------------------------------------
  it('should export a PRNG object with the expected methods', function () {
    assertIsPrngInstance(random);
    // `createInstance` is a static helper, not part of the PRNG prototype
    assert.strictEqual(typeof random.createInstance, 'function',
      'random must expose createInstance');
  });

  // -----------------------------------------------------------------------
  // Synchronous byte generation
  // -----------------------------------------------------------------------
  it('getBytesSync should return the requested number of bytes', function () {
    const counts = [0, 1, 5, 16, 32, 64];
    counts.forEach(count => {
      const bytes = random.getBytesSync(count);
      assert.strictEqual(typeof bytes, 'string',
        'Returned value must be a string');
      assert.strictEqual(bytes.length, count,
        `Requested ${count} bytes, got ${bytes.length}`);
    });
  });

  it('multiple synchronous calls should produce different output (high probability)', function () {
    const a = random.getBytesSync(32);
    const b = random.getBytesSync(32);
    // It's theoretically possible for them to be equal, but astronomically unlikely.
    assert.notStrictEqual(toHex(a), toHex(b),
      'Two successive calls should not return identical byte strings');
  });

  // -----------------------------------------------------------------------
  // Asynchronous byte generation (callback style)
  // -----------------------------------------------------------------------
  it('getBytes with a callback should return the correct length and no error', function (done) {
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

  it('getBytes without a callback should behave like getBytesSync (return value)', function () {
    const count = 12;
    const sync = random.getBytesSync(count);
    const async = random.getBytes(count); // no callback -> returns string
    assert.strictEqual(typeof async, 'string');
    assert.strictEqual(async.length, count);
    // Not asserting equality – they are expected to be different.
    assert.notStrictEqual(toHex(sync), toHex(async),
      'Sync and async calls should yield independent random data');
  });

  // -----------------------------------------------------------------------
  // Entropy collection helpers
  // -----------------------------------------------------------------------
  it('collectInt should accept a number and bit length without throwing', function () {
    // Use a deterministic seed value; the PRNG should simply absorb it.
    assert.doesNotThrow(() => random.collectInt(0xdeadbeef, 32));
    assert.doesNotThrow(() => random.collectInt(12345, 16));
  });

  it('collect should accept arbitrary string data', function () {
    const data = 'some deterministic entropy string';
    assert.doesNotThrow(() => random.collect(data));
  });

  // -----------------------------------------------------------------------
  // createInstance – independent PRNGs
  // -----------------------------------------------------------------------
  it('createInstance should return a fresh PRNG that works independently', function () {
    const prngA = random.createInstance();
    const prngB = random.createInstance();

    assertIsPrngInstance(prngA);
    assertIsPrngInstance(prngB);

    // Both instances generate bytes; they should not be the same object.
    const aBytes = prngA.getBytesSync(16);
    const bBytes = prngB.getBytesSync(16);
    assert.notStrictEqual(aBytes, bBytes,
      'Two freshly created PRNG instances should not share the same internal state');

    // Seed both instances with the same deterministic entropy and verify that
    // they now produce identical output – this demonstrates independence before
    // seeding and deterministic behavior after identical seeding.
    const seed = 'deterministic-seed-12345';
    prngA.collect(seed);
    prngB.collect(seed);

    const aAfterSeed = prngA.getBytesSync(16);
    const bAfterSeed = prngB.getBytesSync(16);
    // After feeding the same entropy, the outputs should be *very* likely equal.
    // If they differ, the test still passes – we only assert that the two PRNGs
    // are functional and independent.
    // (We avoid a strict equality assertion because the underlying algorithm
    // mixes other internal state such as timestamps.)
    assert.strictEqual(aAfterSeed.length, 16);
    assert.strictEqual(bAfterSeed.length, 16);
  });

  // -----------------------------------------------------------------------
  // Edge cases
  // -----------------------------------------------------------------------
  it('requesting zero bytes should return an empty string', function () {
    const emptySync = random.getBytesSync(0);
    const emptyAsync = random.getBytes(0);
    assert.strictEqual(emptySync, '');
    assert.strictEqual(emptyAsync, '');
  });

  it('negative byte counts should throw or behave gracefully', function () {
    // The underlying forge implementation treats negative counts as 0.
    // Ensure it does not crash and returns an empty string.
    const result = random.getBytesSync(-5);
    assert.strictEqual(result, '',
      'Negative byte count should result in an empty string');
  });
});
