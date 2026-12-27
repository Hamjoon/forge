/**
 * mgf.test.js
 *
 * Comprehensive tests for the `mgf` module of the `node-forge` package.
 *
 * The module itself only re‑exports the MGF1 implementation
 * (`forge.mgf1`).  These tests therefore focus on the behaviour of that
 * function – correct output for known vectors, handling of edge cases,
 * and proper error handling.
 *
 * Run with:  mocha mgf.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const mgf = require('node-forge/lib/mgf');   // the module under test

/**
 * Helper: convert a UTF‑8 string to a Forge “binary string”.
 * Forge works with raw bytes stored in a JavaScript string where each
 * character code 0‑255 represents a byte.
 */
function toBinary(str) {
  // Buffer → binary string (Node <=> Forge)
  return Buffer.from(str, 'utf8').toString('binary');
}

/**
 * Helper: compute the expected MGF1 mask using Forge's own hash
 * primitives.  This mirrors the algorithm inside `forge.mgf1` and is
 * used to generate reference values for the tests.
 *
 * @param {String} seed   binary string seed
 * @param {Number} maskLen desired mask length in bytes
 * @param {Object} md     a Forge message‑digest instance (e.g. sha1, sha256)
 * @returns {String} binary string mask of length `maskLen`
 */
function referenceMgf1(seed, maskLen, md) {
  const hLen = md.digestLength;
  let T = '';
  const count = Math.ceil(maskLen / hLen);
  for (let i = 0; i < count; ++i) {
    // I2OSP(i, 4) – 4‑byte big‑endian counter
    const c = String.fromCharCode(
      (i >>> 24) & 0xff,
      (i >>> 16) & 0xff,
      (i >>> 8) & 0xff,
      i & 0xff
    );
    md.start();
    md.update(seed + c);
    T += md.digest().getBytes();
  }
  return T.substr(0, maskLen);
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------
describe('node-forge/lib/mgf (MGF1)', function () {

  // -------------------------------------------------------------------------
  // Basic sanity checks
  // -------------------------------------------------------------------------
  it('should expose an object with a function `mgf1`', function () {
    assert.ok(mgf);
    assert.ok(typeof mgf === 'object');
    assert.ok(typeof mgf.mgf1 === 'function');
    // The exported function must be identical to forge.mgf1
    assert.strictEqual(mgf.mgf1, forge.mgf1);
  });

  // -------------------------------------------------------------------------
  // Known‑answer test (KAT) – SHA‑1, 1 block (mask length = hash size)
  // -------------------------------------------------------------------------
  it('should generate the correct mask for SHA‑1 with a single block', function () {
    const seed = toBinary('seed');          // binary seed
    const maskLen = 20;                     // SHA‑1 output size
    const expected = referenceMgf1(seed, maskLen, forge.md.sha1.create());

    const actual = mgf.mgf1(seed, maskLen);
    assert.strictEqual(actual, expected);
    assert.strictEqual(actual.length, maskLen);
  });

  // -------------------------------------------------------------------------
  // Known‑answer test – SHA‑1, multiple blocks (mask length > hash size)
  // -------------------------------------------------------------------------
  it('should generate the correct mask for SHA‑1 when mask length > hash size', function () {
    const seed = toBinary('test‑seed');
    const maskLen = 45; // 2 full SHA‑1 blocks (40) + 5 extra bytes
    const expected = referenceMgf1(seed, maskLen, forge.md.sha1.create());

    const actual = mgf.mgf1(seed, maskLen);
    assert.strictEqual(actual, expected);
    assert.strictEqual(actual.length, maskLen);
  });

  // -------------------------------------------------------------------------
  // Using a different hash (SHA‑256) – verify that the optional `md` argument works
  // -------------------------------------------------------------------------
  it('should honour a custom message‑digest (SHA‑256)', function () {
    const seed = toBinary('another‑seed');
    const maskLen = 64; // two SHA‑256 blocks
    const md = forge.md.sha256.create();
    const expected = referenceMgf1(seed, maskLen, md);

    // Pass the same md instance (forge.mgf1 clones it internally, so we can reuse)
    const actual = mgf.mgf1(seed, maskLen, md);
    assert.strictEqual(actual, expected);
    assert.strictEqual(actual.length, maskLen);
  });

  // -------------------------------------------------------------------------
  // Edge case – zero‑length mask
  // -------------------------------------------------------------------------
  it('should return an empty string when mask length is zero', function () {
    const seed = toBinary('any');
    const actual = mgf.mgf1(seed, 0);
    assert.strictEqual(actual, '');
  });

  // -------------------------------------------------------------------------
  // Edge case – non‑string seed (Buffer)
  // -------------------------------------------------------------------------
  it('should accept a Buffer as seed by converting it to a binary string', function () {
    const bufSeed = Buffer.from('buffer‑seed', 'utf8');
    const seedBinary = bufSeed.toString('binary');
    const maskLen = 20;

    const expected = referenceMgf1(seedBinary, maskLen, forge.md.sha1.create());
    const actual = mgf.mgf1(bufSeed, maskLen); // mgf1 internally calls `forge.util.createBuffer`
    assert.strictEqual(actual, expected);
  });

  // -------------------------------------------------------------------------
  // Invalid input – negative mask length
  // -------------------------------------------------------------------------
  it('should throw when mask length is negative', function () {
    const seed = toBinary('neg‑test');
    assert.throws(() => {
      mgf.mgf1(seed, -5);
    }, /maskLen/);
  });

  // -------------------------------------------------------------------------
  // Invalid input – non‑integer mask length
  // -------------------------------------------------------------------------
  it('should throw when mask length is not an integer', function () {
    const seed = toBinary('float‑len');
    assert.throws(() => {
      mgf.mgf1(seed, 10.5);
    }, /maskLen/);
  });

  // -------------------------------------------------------------------------
  // Consistency with forge.mgf1 (the source implementation)
  // -------------------------------------------------------------------------
  it('should produce identical output to forge.mgf1 directly', function () {
    const seed = toBinary('consistency‑seed');
    const maskLen = 30;
    const md = forge.md.sha1.create();

    const viaMgf = mgf.mgf1(seed, maskLen, md);
    const viaForge = forge.mgf1(seed, maskLen, md);
    assert.strictEqual(viaMgf, viaForge);
  });
});
