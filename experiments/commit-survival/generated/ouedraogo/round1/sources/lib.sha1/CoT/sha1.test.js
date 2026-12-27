/**
 * Mocha test suite for the `node-forge/lib/sha1` module.
 *
 * The exported API of the module is:
 *
 *   - sha1.create(): Object
 *       Returns a message‑digest object (`md`) that implements:
 *         * md.start(): md               – (re)initialises the digest state
 *         * md.update(msg, encoding): md – updates the digest with `msg`
 *               `encoding` can be `'raw'` (default) or `'utf8'`
 *         * md.digest(): ByteStringBuffer – finalises and returns the 20‑byte SHA‑1 digest
 *
 * The internal helpers `_init` and `_update` are **not** exported; they are exercised
 * indirectly through the public API (e.g. calling `sha1.create()` triggers `_init`,
 * and feeding data via `md.update()` triggers `_update`).
 *
 * The tests below cover:
 *   1. Basic functionality (known vectors)
 *   2. Edge‑cases such as empty input, multi‑chunk updates, large inputs,
 *      UTF‑8 handling, state reset, and invalid arguments.
 *   3. Indirect verification that the internal initialization and update
 *      mechanisms work correctly.
 *
 * Node’s built‑in `assert` module is used for assertions and the built‑in
 * `crypto` module is used to generate reference SHA‑1 digests.
 */

const assert = require('assert');
const crypto = require('crypto');
const forge = require('node-forge');
const sha1 = require('node-forge/lib/sha1');

/**
 * Helper: convert a forge ByteStringBuffer to a hex string.
 * @param {forge.util.ByteStringBuffer} buf
 * @returns {string}
 */
function bufferToHex(buf) {
  // `buf.getBytes()` returns a binary string; forge can turn that into hex.
  return forge.util.bytesToHex(buf.getBytes());
}

/**
 * Helper: compute SHA‑1 using Node’s crypto for a ground‑truth value.
 * @param {string|Buffer} data
 * @param {string} [encoding] – only used when `data` is a string
 * @returns {string} hex representation
 */
function cryptoSha1Hex(data, encoding) {
  return crypto.createHash('sha1').update(data, encoding).digest('hex');
}

/* -------------------------------------------------------------------------- */
/*                               Test Suite                                  */
/* -------------------------------------------------------------------------- */

describe('node-forge sha1 module', function () {
  /* ---------------------------------------------------------------------- */
  /* 1. Basic known‑answer tests                                            */
  /* ---------------------------------------------------------------------- */
  it('should compute SHA‑1 of an empty string correctly', function () {
    const md = sha1.create();
    const digest = md.digest(); // no prior update
    const expected = cryptoSha1Hex('');
    assert.strictEqual(bufferToHex(digest), expected);
  });

  it('should compute SHA‑1 of "abc" correctly', function () {
    const md = sha1.create();
    md.update('abc');
    const digest = md.digest();
    const expected = cryptoSha1Hex('abc');
    assert.strictEqual(bufferToHex(digest), expected);
  });

  it('should handle UTF‑8 input when encoding is set to "utf8"', function () {
    const str = '✓ à la mode 🌟'; // contains multibyte characters
    const md = sha1.create();
    md.update(str, 'utf8');
    const digest = md.digest();
    const expected = cryptoSha1Hex(str, 'utf8');
    assert.strictEqual(bufferToHex(digest), expected);
  });

  /* ---------------------------------------------------------------------- */
  /* 2. Edge‑case & robustness tests                                        */
  /* ---------------------------------------------------------------------- */
  it('should return the same result when the input is supplied in chunks', function () {
    const full = 'The quick brown fox jumps over the lazy dog';
    const md1 = sha1.create();
    md1.update(full);
    const digest1 = md1.digest();

    const md2 = sha1.create();
    md2.update('The quick ');
    md2.update('brown fox ');
    md2.update('jumps over ');
    md2.update('the lazy dog');
    const digest2 = md2.digest();

    const expected = cryptoSha1Hex(full);
    assert.strictEqual(bufferToHex(digest1), expected);
    assert.strictEqual(bufferToHex(digest2), expected);
    assert.strictEqual(bufferToHex(digest1), bufferToHex(digest2));
  });

  it('should correctly process input larger than one block (64 bytes)', function () {
    const longStr = 'a'.repeat(200); // 200 bytes > 3 × 64
    const md = sha1.create();
    md.update(longStr);
    const digest = md.digest();
    const expected = cryptoSha1Hex(longStr);
    assert.strictEqual(bufferToHex(digest), expected);
  });

  it('should correctly handle an explicit empty update before digest', function () {
    const md = sha1.create();
    md.update(''); // explicit no‑op update
    const digest = md.digest();
    const expected = cryptoSha1Hex('');
    assert.strictEqual(bufferToHex(digest), expected);
  });

  it('should reset state with start() and produce a new digest', function () {
    const md = sha1.create();
    md.update('first');
    const firstDigest = md.digest();
    const expectedFirst = cryptoSha1Hex('first');
    assert.strictEqual(bufferToHex(firstDigest), expectedFirst);

    // Reset and compute a different message
    md.start();
    md.update('second');
    const secondDigest = md.digest();
    const expectedSecond = cryptoSha1Hex('second');
    assert.strictEqual(bufferToHex(secondDigest), expectedSecond);
  });

  it('should initialise internal padding only once (multiple creates)', function () {
    // First create triggers _init()
    const md1 = sha1.create();
    md1.update('test');
    const d1 = md1.digest();

    // Second create should reuse the already‑initialised padding
    const md2 = sha1.create();
    md2.update('test');
    const d2 = md2.digest();

    const expected = cryptoSha1Hex('test');
    assert.strictEqual(bufferToHex(d1), expected);
    assert.strictEqual(bufferToHex(d2), expected);
  });

  it('should throw a TypeError when a non‑string, non‑Buffer is supplied to update', function () {
    const md = sha1.create();
    assert.throws(() => {
      // Passing a number will cause `msg.length` to be undefined → TypeError
      md.update(12345);
    }, TypeError);
  });

  it('should accept a Buffer as raw input (encoding omitted)', function () {
    const buf = Buffer.from('buffered data');
    const md = sha1.create();
    // Buffer is coerced to a binary string via .toString('binary')
    // forge.util.encodeUtf8 is not called because encoding is undefined.
    md.update(buf);
    const digest = md.digest();
    const expected = cryptoSha1Hex(buf);
    assert.strictEqual(bufferToHex(digest), expected);
  });

  /* ---------------------------------------------------------------------- */
  /* 3. Indirect verification of internal helpers                           */
  /* ---------------------------------------------------------------------- */
  it('should correctly process data when _update is invoked internally (via many small chunks)', function () {
    // Create a message that forces the internal loop to run many times
    const parts = Array(50).fill('1234567890'); // 10 bytes × 50 = 500 bytes
    const md = sha1.create();
    parts.forEach(p => md.update(p));
    const digest = md.digest();

    const full = parts.join('');
    const expected = cryptoSha1Hex(full);
    assert.strictEqual(bufferToHex(digest), expected);
  });
});
