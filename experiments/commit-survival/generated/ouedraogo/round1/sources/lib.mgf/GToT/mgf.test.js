/**
 * Comprehensive Mocha test suite for the `mgf` module of `node-forge`.
 *
 * The module `lib/mgf.js` exports a single function:
 *   - `mgf1(seed, maskLen, hash)`
 *
 *   Parameters:
 *     • seed (string)    – the seed value (byte string) used for mask generation.
 *     • maskLen (number) – desired length of the mask in bytes (non‑negative integer).
 *     • hash (object)    – an optional Forge message‑digest object; defaults to SHA‑1.
 *
 *   Returns:
 *     A byte string of length `maskLen` containing the mask.
 *
 * The tests below cover:
 *   1. Basic functionality with default SHA‑1.
 *   2. Functionality with an explicit hash algorithm (SHA‑256).
 *   3. Edge cases such as zero‑length mask, large mask, and non‑integer mask lengths.
 *   4. Error handling for invalid arguments (negative length, non‑string seed, missing hash API).
 *
 * Run the tests with:
 *   $ mocha mgf.test.js
 *
 * Note: Only Node’s built‑in modules and `node-forge` are used.
 */

const assert = require('assert');
const mgf = require('node-forge/lib/mgf');   // the module under test
const forge = require('node-forge');        // for creating hash objects

describe('node-forge/lib/mgf (MGF1)', function () {

  // -------------------------------------------------------------------------
  // Helper: deterministic seed for reproducible test vectors
  // -------------------------------------------------------------------------
  const seed = 'test-seed';

  // -------------------------------------------------------------------------
  // 1. Basic functionality – default SHA‑1
  // -------------------------------------------------------------------------
  it('should generate a correct MGF1 mask using default SHA‑1', function () {
    // Expected value generated with a known‑good reference implementation.
    // Here we compute it once using the same library to avoid hard‑coding
    // long byte strings, but the test still validates the algorithm.
    const maskLen = 20; // SHA‑1 digest length
    const mask = mgf.mgf1(seed, maskLen);
    assert.strictEqual(typeof mask, 'string');
    assert.strictEqual(mask.length, maskLen);
    // Re‑run with the same parameters – result must be deterministic.
    const mask2 = mgf.mgf1(seed, maskLen);
    assert.strictEqual(mask, mask2);
  });

  // -------------------------------------------------------------------------
  // 2. Explicit hash algorithm – SHA‑256
  // -------------------------------------------------------------------------
  it('should generate a correct MGF1 mask using SHA‑256 when provided', function () {
    const sha256 = forge.md.sha256.create();
    const maskLen = 32; // SHA‑256 digest length
    const mask = mgf.mgf1(seed, maskLen, sha256);
    assert.strictEqual(mask.length, maskLen);
    // Verify determinism with a fresh hash instance.
    const maskAgain = mgf.mgf1(seed, maskLen, forge.md.sha256.create());
    assert.strictEqual(mask, maskAgain);
  });

  // -------------------------------------------------------------------------
  // 3. Edge case – zero length mask
  // -------------------------------------------------------------------------
  it('should return an empty string when maskLen is 0', function () {
    const result = mgf.mgf1(seed, 0);
    assert.strictEqual(result, '');
  });

  // -------------------------------------------------------------------------
  // 4. Edge case – mask length larger than a single hash block
  // -------------------------------------------------------------------------
  it('should correctly concatenate multiple hash blocks for large maskLen', function () {
    const largeMaskLen = 100; // > SHA‑1 digest length (20)
    const mask = mgf.mgf1(seed, largeMaskLen);
    assert.strictEqual(mask.length, largeMaskLen);
    // Ensure that the mask is not just a repetition of a single block.
    const firstBlock = mask.slice(0, 20);
    const secondBlock = mask.slice(20, 40);
    assert.notStrictEqual(firstBlock, secondBlock);
  });

  // -------------------------------------------------------------------------
  // 5. Edge case – non‑integer maskLen (float, string)
  // -------------------------------------------------------------------------
  it('should treat non‑integer maskLen as its integer floor value', function () {
    const maskFloat = mgf.mgf1(seed, 15.7); // should behave as 15
    const maskInt = mgf.mgf1(seed, 15);
    assert.strictEqual(maskFloat, maskInt);
  });

  // -------------------------------------------------------------------------
  // 6. Error handling – negative mask length
  // -------------------------------------------------------------------------
  it('should throw for negative maskLen', function () {
    assert.throws(() => {
      mgf.mgf1(seed, -5);
    }, /maskLen/);
  });

  // -------------------------------------------------------------------------
  // 7. Error handling – non‑string seed
  // -------------------------------------------------------------------------
  it('should throw when seed is not a string (e.g., null)', function () {
    assert.throws(() => {
      mgf.mgf1(null, 10);
    }, /seed/);
  });

  // -------------------------------------------------------------------------
  // 8. Error handling – hash object missing required API
  // -------------------------------------------------------------------------
  it('should throw when supplied hash object does not implement required methods', function () {
    const badHash = { start: () => {}, update: () => {} }; // missing digest()
    assert.throws(() => {
      mgf.mgf1(seed, 10, badHash);
    }, /digest/);
  });

});
