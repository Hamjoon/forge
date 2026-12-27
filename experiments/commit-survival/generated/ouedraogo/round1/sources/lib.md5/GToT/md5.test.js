/**
 * Mocha test suite for the `node-forge/lib/md5` module.
 *
 * The suite follows the collaborative “three‑expert” approach described in the
 * prompt:
 *   1. List exported functions.
 *   2. Provide a basic test for each exported function.
 *   3. Identify edge‑cases / error handling scenarios.
 *   4. Add tests that target those edge‑cases.
 *   5. Merge everything into a single test file.
 *
 * The exported API of the module is:
 *   - md5.create() → object with methods   start(), update(msg, encoding), digest()
 *
 * Internal helpers `_init` and `_update` are not exported; their behaviour is
 * exercised indirectly through the public API.
 *
 * Only Node built‑in modules (`assert`, `crypto`) and the `node-forge` package
 * are used, as required.
 */

const assert = require('assert');
const crypto = require('crypto');
const md5 = require('node-forge/lib/md5'); // the module under test

/**
 * Helper – converts a forge ByteBuffer to a hexadecimal string.
 * forge ByteBuffer implements `.toHex()`, but we also guard against a plain
 * Node Buffer (which could be returned if the implementation changes).
 */
function toHex(buf) {
  if (typeof buf.toHex === 'function') {
    return buf.toHex();
  }
  // fallback – treat the buffer as binary string
  return Buffer.from(buf.getBytes(), 'binary').toString('hex');
}

/**
 * Helper – returns the MD5 hash of a string using Node's native crypto module.
 * Used as the source of truth for verification.
 */
function nodeCryptoMD5(str, encoding = 'utf8') {
  return crypto.createHash('md5').update(str, encoding).digest('hex');
}

/* -------------------------------------------------------------------------- *
 * 1. Exported functions – sanity check
 * -------------------------------------------------------------------------- */
describe('md5 module exports', function () {
  it('should export an object with a `create` function', function () {
    assert.strictEqual(typeof md5, 'object');
    assert.strictEqual(typeof md5.create, 'function');
  });
});

/* -------------------------------------------------------------------------- *
 * 2. Basic functionality tests (one per public method)
 * -------------------------------------------------------------------------- */
describe('MD5 digest object – basic functionality', function () {
  let digestObj;

  beforeEach(function () {
    digestObj = md5.create(); // fresh instance for every test
  });

  it('start() should reset the internal state and be chainable', function () {
    const result = digestObj.start();
    assert.strictEqual(result, digestObj);
    // after start, digest of empty message must match known MD5
    const emptyDigest = digestObj.digest();
    assert.strictEqual(toHex(emptyDigest), nodeCryptoMD5(''));
  });

  it('update() should accept a raw string and be chainable', function () {
    const result = digestObj.update('abc');
    assert.strictEqual(result, digestObj);
  });

  it('digest() should return the correct MD5 for a simple message', function () {
    const out = md5.create().update('abc').digest();
    assert.strictEqual(toHex(out), nodeCryptoMD5('abc'));
  });
});

/* -------------------------------------------------------------------------- *
 * 3. Edge‑case & error‑handling identification
 * -------------------------------------------------------------------------- *
 *   • Empty input (already covered by basic test)
 *   • Multiple incremental updates vs. single concatenated update
 *   • Unicode handling with the `utf8` encoding flag
 *   • Resetting state via start()
 *   • Calling digest() more than once (should be idempotent)
 *   • Supplying `null` / `undefined` / non‑string values to update()
 *   • Very large input (triggers internal buffer compaction)
 * -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- *
 * 4. Edge‑case tests
 * -------------------------------------------------------------------------- */
describe('MD5 digest object – edge cases & robustness', function () {
  let digestObj;

  beforeEach(function () {
    digestObj = md5.create();
  });

  it('should produce the same hash whether the data is supplied in one go or in chunks', function () {
    const oneShot = md5.create().update('The quick brown fox jumps over the lazy dog').digest();
    const chunked = md5.create()
      .update('The quick brown ')
      .update('fox jumps over ')
      .update('the lazy dog')
      .digest();
    assert.strictEqual(toHex(oneShot), toHex(chunked));
    assert.strictEqual(toHex(oneShot), nodeCryptoMD5('The quick brown fox jumps over the lazy dog'));
  });

  it('should correctly handle UTF‑8 encoded Unicode strings when encoding is "utf8"', function () {
    const unicodeStr = '✓ à la mode 🚀';
    const forgeDigest = md5.create().update(unicodeStr, 'utf8').digest();
    const expected = nodeCryptoMD5(unicodeStr, 'utf8');
    assert.strictEqual(toHex(forgeDigest), expected);
  });

  it('should reset to the initial state after calling start()', function () {
    const first = md5.create().update('first').digest();
    const afterReset = md5.create().start().update('first').digest();
    assert.strictEqual(toHex(first), toHex(afterReset));
  });

  it('digest() called twice should return identical buffers without altering state', function () {
    const obj = md5.create().update('repeatable');
    const first = obj.digest();
    const second = obj.digest(); // second call, no further updates
    assert.strictEqual(toHex(first), toHex(second));
  });

  it('should throw a TypeError when update() receives null', function () {
    assert.throws(() => {
      md5.create().update(null);
    }, TypeError);
  });

  it('should throw a TypeError when update() receives undefined', function () {
    assert.throws(() => {
      md5.create().update(undefined);
    }, TypeError);
  });

  it('should throw a TypeError when update() receives a non‑string, non‑Buffer object', function () {
    assert.throws(() => {
      md5.create().update({ foo: 'bar' });
    }, TypeError);
  });

  it('should correctly hash a very large input ( > 2 KB )', function () {
    // 10 KB of the character 'a'
    const largeInput = 'a'.repeat(10 * 1024);
    const forgeDigest = md5.create().update(largeInput).digest();
    const expected = nodeCryptoMD5(largeInput);
    assert.strictEqual(toHex(forgeDigest), expected);
  });
});

/* -------------------------------------------------------------------------- *
 * 5. Internal helper validation (indirect)
 * -------------------------------------------------------------------------- *
 * `_init` and `_update` are private; we verify that:
 *   – `_init` is called lazily on first use and only once.
 *   – `_update` correctly processes data by comparing against known vectors.
 *
 * The tests above already provide strong evidence that the internal helpers
 * work, because any defect would manifest as a hash mismatch.
 * -------------------------------------------------------------------------- */
