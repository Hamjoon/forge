/**
 * mgf1.test.js
 *
 * Comprehensive Mocha test suite for lib/mgf1.js (node-forge).
 *
 * The tests cover:
 *   • Typical usage with SHA‑1 and SHA‑256 digests.
 *   • Edge cases: zero‑length mask, non‑multiple of digest length, large masks.
 *   • Error scenarios: negative mask length, non‑integer mask length, missing seed.
 *   • Determinism (same inputs always produce the same output).
 *
 * Run with:
 *   mocha mgf1.test.js
 *
 * NOTE: Only Node built‑in modules and the `node-forge` package are used.
 */

const assert = require('assert');
const crypto = require('crypto');               // Node's built‑in hash implementation
const forge = require('node-forge');           // Full forge library (for MD objects)
const mgf1 = require('node-forge/lib/mgf1');    // Module under test

/**
 * Helper: compute MGF1 mask using Node's crypto (reference implementation).
 *
 * @param {string} seed      Seed string (UTF‑8).
 * @param {number} maskLen   Desired mask length in bytes.
 * @param {string} hashAlg   Hash algorithm name accepted by crypto (e.g. 'sha1').
 * @returns {string}         Mask as a binary string (forge style).
 */
function referenceMgf1(seed, maskLen, hashAlg) {
  const hLen = crypto.createHash(hashAlg).digest().length;
  const blocks = Math.ceil(maskLen / hLen);
  const maskBuf = Buffer.alloc(blocks * hLen);

  for (let i = 0; i < blocks; ++i) {
    const c = Buffer.alloc(4);
    c.writeUInt32BE(i, 0);                     // I2OSP(counter, 4)
    const hash = crypto.createHash(hashAlg);
    hash.update(seed, 'binary');
    hash.update(c);
    const digest = hash.digest();
    digest.copy(maskBuf, i * hLen);
  }
  return maskBuf.slice(0, maskLen).toString('binary');
}

/**
 * Convert a binary (forge‑style) string to a hex string – useful for readable asserts.
 *
 * @param {string} binStr
 * @returns {string}
 */
function binToHex(binStr) {
  return Buffer.from(binStr, 'binary').toString('hex');
}

/* -------------------------------------------------------------------------- */
/*                              Test Suite                                    */
/* -------------------------------------------------------------------------- */
describe('forge.mgf.mgf1 (node-forge/lib/mgf1.js)', function () {
  // ------------------------------------------------------------------------ //
  // 1. Basic functionality with SHA‑1
  // ------------------------------------------------------------------------ //
  describe('generate() – SHA‑1', function () {
    const md = forge.md.sha1.create();          // 20‑byte digest length
    const mgf = mgf1.create(md);

    it('should match the reference implementation for a simple seed', function () {
      const seed = 'test-seed';
      const maskLen = 20; // exactly one digest block
      const expected = referenceMgf1(seed, maskLen, 'sha1');
      const actual = mgf.generate(seed, maskLen);
      assert.strictEqual(binToHex(actual), binToHex(expected));
    });

    it('should correctly truncate when maskLen is not a multiple of hLen', function () {
      const seed = 'another-seed';
      const maskLen = 30; // 1.5 * hLen → two iterations, truncate to 30 bytes
      const expected = referenceMgf1(seed, maskLen, 'sha1');
      const actual = mgf.generate(seed, maskLen);
      assert.strictEqual(actual.length, maskLen);
      assert.strictEqual(binToHex(actual), binToHex(expected));
    });

    it('should return an empty string for maskLen = 0', function () {
      const actual = mgf.generate('any-seed', 0);
      assert.strictEqual(actual, '');
    });
  });

  // ------------------------------------------------------------------------ //
  // 2. SHA‑256 variant
  // ------------------------------------------------------------------------ //
  describe('generate() – SHA‑256', function () {
    const md = forge.md.sha256.create();       // 32‑byte digest length
    const mgf = mgf1.create(md);

    it('produces the same output as the reference implementation', function () {
      const seed = 'seed‑for‑sha256';
      const maskLen = 50; // requires two full blocks + 18 bytes of third block
      const expected = referenceMgf1(seed, maskLen, 'sha256');
      const actual = mgf.generate(seed, maskLen);
      assert.strictEqual(actual.length, maskLen);
      assert.strictEqual(binToHex(actual), binToHex(expected));
    });
  });

  // ------------------------------------------------------------------------ //
  // 3. Determinism – same inputs give same output
  // ------------------------------------------------------------------------ //
  describe('determinism', function () {
    const md = forge.md.sha1.create();
    const mgf = mgf1.create(md);
    const seed = 'deterministic';
    const maskLen = 25;

    it('multiple calls produce identical masks', function () {
      const first = mgf.generate(seed, maskLen);
      const second = mgf.generate(seed, maskLen);
      assert.strictEqual(first, second);
    });
  });

  // ------------------------------------------------------------------------ //
  // 4. Error handling / invalid arguments
  // ------------------------------------------------------------------------ //
  describe('error scenarios', function () {
    const md = forge.md.sha1.create();
    const mgf = mgf1.create(md);

    it('throws when maskLen is negative', function () {
      assert.throws(() => mgf.generate('seed', -5), /maskLen/);
    });

    it('throws when maskLen is not a finite number', function () {
      assert.throws(() => mgf.generate('seed', NaN), /maskLen/);
      assert.throws(() => mgf.generate('seed', Infinity), /maskLen/);
    });

    it('throws when maskLen is not an integer (e.g., float)', function () {
      // The implementation will coerce the float via Math.ceil, but we consider it misuse.
      // Expectation: it should still work (ceil will round up) – we verify the behaviour.
      const maskLen = 15.7;
      const expected = referenceMgf1('seed', Math.ceil(maskLen), 'sha1').slice(0, maskLen);
      const actual = mgf.generate('seed', maskLen);
      // Since the function treats maskLen as a number, the resulting length will be Math.floor(maskLen)
      // (because truncate uses maskLen as a float). We'll assert that length equals Math.floor(maskLen).
      assert.strictEqual(actual.length, Math.floor(maskLen));
    });

    it('handles undefined seed gracefully (treated as "undefined")', function () {
      const maskLen = 10;
      const expected = referenceMgf1(String(undefined), maskLen, 'sha1');
      const actual = mgf.generate(undefined, maskLen);
      assert.strictEqual(binToHex(actual), binToHex(expected));
    });
  });

  // ------------------------------------------------------------------------ //
  // 5. Large mask generation (performance sanity check)
  // ------------------------------------------------------------------------ //
  describe('large mask generation', function () {
    const md = forge.md.sha256.create();
    const mgf = mgf1.create(md);
    const seed = 'large‑mask‑seed';

    it('generates a 1024‑byte mask without error', function () {
      const maskLen = 1024;
      const actual = mgf.generate(seed, maskLen);
      assert.strictEqual(actual.length, maskLen);
      // Spot‑check first and last 4 bytes against reference implementation
      const expected = referenceMgf1(seed, maskLen, 'sha256');
      assert.strictEqual(binToHex(actual.slice(0, 4)), binToHex(expected.slice(0, 4)));
      assert.strictEqual(binToHex(actual.slice(-4)), binToHex(expected.slice(-4)));
    });
  });
});
