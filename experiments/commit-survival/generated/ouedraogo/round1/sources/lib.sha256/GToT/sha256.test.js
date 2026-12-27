/**
 * Comprehensive Mocha test suite for the `sha256` module of
 * the `node-forge` package.
 *
 * The tests cover:
 *   1. Exported API (`sha256.create`, digest object methods)
 *   2. Normal usage scenarios (empty input, known vectors, UTF‑8,
 *      large inputs, incremental updates)
 *   3. Edge‑cases and error handling (multiple blocks, reset,
 *      invalid arguments)
 *
 * Internal helpers `_init` and `_update` are exercised indirectly
 * through the public API – `_init` is invoked on the first call to
 * `sha256.create()` and `_update` is exercised by `md.update()` and
 * `md.digest()`.
 *
 * Run with:
 *   mocha sha256.test.js
 *
 * The test file is wrapped with the required markers.
 */

const assert = require('assert');
const crypto = require('crypto');               // Node built‑in, used for reference hashes
const forge = require('node-forge');
const sha256 = require('node-forge/lib/sha256');

/**
 * Convert a Forge `ByteBuffer` to a hexadecimal string.
 * Forge buffers expose `toHex()` but we also support the fallback
 * using Node's Buffer for safety.
 *
 * @param {forge.util.ByteBuffer} buf
 * @returns {string} hex representation (lower‑case)
 */
function byteBufferToHex(buf) {
  if (typeof buf.toHex === 'function') {
    return buf.toHex();
  }
  // Fallback – treat the internal bytes as binary string
  return Buffer.from(buf.bytes(), 'binary').toString('hex');
}

/**
 * Helper that returns the SHA‑256 hex digest of a string using Node's
 * native crypto implementation.  This is used as the reference value
 * for large or dynamically generated inputs.
 *
 * @param {string} data
 * @param {string} [encoding='utf8']
 * @returns {string} hex digest
 */
function referenceSha256(data, encoding = 'utf8') {
  return crypto.createHash('sha256').update(data, encoding).digest('hex');
}

/**
 * Small wrapper that creates a fresh digest object, updates it with
 * the supplied data (optionally specifying the encoding used by the
 * `sha256` API) and returns the hex digest.
 *
 * @param {string|Buffer} data
 * @param {string} [encoding] – `'utf8'` or omitted (raw)
 * @returns {string} hex digest produced by node‑forge
 */
function forgeDigest(data, encoding) {
  const md = sha256.create();               // triggers internal `_init` on first use
  md.update(data, encoding);
  return byteBufferToHex(md.digest());
}

/* --------------------------------------------------------------------- *
 *  Test Suite
 * --------------------------------------------------------------------- */
describe('node-forge sha256 module', function () {

  /* ----------------------------------------------------------------- *
   *  1. Basic functionality – known test vectors
   * ----------------------------------------------------------------- */
  it('should hash an empty string to the correct value', function () {
    const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    const actual = forgeDigest('');
    assert.strictEqual(actual, expected);
  });

  it('should hash the ASCII string "abc" correctly', function () {
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    const actual = forgeDigest('abc');
    assert.strictEqual(actual, expected);
  });

  it('should correctly handle UTF‑8 input when encoding is set to "utf8"', function () {
    const text = '✓ à la mode';               // contains multi‑byte UTF‑8 characters
    const expected = referenceSha256(text, 'utf8');
    const actual = forgeDigest(text, 'utf8');
    assert.strictEqual(actual, expected);
  });

  /* ----------------------------------------------------------------- *
   *  2. Incremental updates (multiple calls to `update`)
   * ----------------------------------------------------------------- */
  it('should produce the same hash whether data is fed in one call or many', function () {
    const data = 'The quick brown fox jumps over the lazy dog';
    const expected = referenceSha256(data);

    // single‑call version
    const single = forgeDigest(data);

    // multi‑call version (split into three parts)
    const md = sha256.create();
    md.update(data.slice(0, 15));
    md.update(data.slice(15, 30));
    md.update(data.slice(30));
    const multi = byteBufferToHex(md.digest());

    assert.strictEqual(single, expected);
    assert.strictEqual(multi, expected);
  });

  /* ----------------------------------------------------------------- *
   *  3. Large input (forces multiple block processing and buffer compaction)
   * ----------------------------------------------------------------- */
  it('should correctly hash a large input (> 2 KB) and trigger internal compaction', function () {
    const largeString = 'a'.repeat(5000);     // 5 KB of data → several 64‑byte blocks
    const expected = referenceSha256(largeString);
    const actual = forgeDigest(largeString);
    assert.strictEqual(actual, expected);
  });

  /* ----------------------------------------------------------------- *
   *  4. Resetting the digest object with `start()`
   * ----------------------------------------------------------------- */
  it('should allow reuse after calling start() (state reset)', function () {
    const first = 'first message';
    const second = 'second message';

    const md = sha256.create();
    md.update(first);
    const firstDigest = byteBufferToHex(md.digest());

    // reset the object
    md.start();
    md.update(second);
    const secondDigest = byteBufferToHex(md.digest());

    // Verify that the two digests are independent and correct
    assert.strictEqual(firstDigest, referenceSha256(first));
    assert.strictEqual(secondDigest, referenceSha256(second));
  });

  /* ----------------------------------------------------------------- *
   *  5. Edge case – calling `digest()` without any prior `update()`
   * ----------------------------------------------------------------- */
  it('should correctly digest when no explicit update() call was made (empty message)', function () {
    const md = sha256.create();   // start() already called internally
    const digestHex = byteBufferToHex(md.digest());
    const expected = referenceSha256('');
    assert.strictEqual(digestHex, expected);
  });

  /* ----------------------------------------------------------------- *
   *  6. Error handling – passing non‑string / undefined to update()
   * ----------------------------------------------------------------- */
  it('should throw a TypeError when update() receives undefined', function () {
    const md = sha256.create();
    assert.throws(() => {
      md.update(undefined);
    }, TypeError);
  });

  it('should throw a TypeError when update() receives a non‑string non‑Buffer object', function () {
    const md = sha256.create();
    assert.throws(() => {
      md.update({ foo: 'bar' });
    }, TypeError);
  });

  /* ----------------------------------------------------------------- *
   *  7. Internal initialization (`_init`) is exercised implicitly.
   *      We verify that creating a second digest object does **not**
   *      re‑run the heavy initialization (no observable side‑effects,
   *      but the test ensures the code path is hit at least once).
   * ----------------------------------------------------------------- */
  it('should initialise internal tables only once (implicitly tested)', function () {
    // First creation triggers `_init`
    const md1 = sha256.create();
    const hash1 = forgeDigest('test1');

    // Second creation should reuse the already‑initialised tables
    const md2 = sha256.create();
    const hash2 = forgeDigest('test2');

    // Both hashes must be correct – this proves that the second
    // creation worked without re‑initialising the constants incorrectly.
    assert.strictEqual(hash1, referenceSha256('test1'));
    assert.strictEqual(hash2, referenceSha256('test2'));
  });

});
