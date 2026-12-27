/**
 * Mocha test suite for the `mgf` module of `node-forge`.
 *
 * The module exports the mask‑generation function `mgf1` (RFC 8017 MGF1).
 * Signature:
 *   mgf1(seed: string, maskLen: number, md: MessageDigest) => string
 *
 * The tests cover:
 *   • Basic correct operation with known vectors
 *   • Handling of zero‑length mask
 *   • Behaviour with non‑integer or negative mask lengths
 *   • Validation of required arguments (seed, maskLen, md)
 *
 * Run with:
 *   mocha mgf.test.js
 *
 * Note: The test file must be placed where `node_modules` is reachable,
 *       e.g. in the project root next to `package.json`.
 */

const assert = require('assert');
const forge = require('node-forge');
const mgf = require('node-forge/lib/mgf'); // loads forge.mgf and assigns mgf1

// Helper: convert Forge binary string (raw bytes) to hex for easy comparison
function binToHex(binStr) {
  // Node Buffer understands binary strings as 'binary' encoding
  return Buffer.from(binStr, 'binary').toString('hex');
}

/**
 * Exported functions from the module (with signatures)
 *
 *   mgf1(seed: string, maskLen: number, md: MessageDigest) => string
 *
 * `forge.mgf` is an object; the only public function we need to test is
 * `forge.mgf.mgf1`.
 */
describe('node-forge/lib/mgf (mgf module)', function () {

  // -------------------------------------------------------------------------
  // Basic functionality tests
  // -------------------------------------------------------------------------
  describe('mgf1 – basic operation', function () {
    it('should generate a mask of the requested length', function () {
      const seed = 'test-seed';
      const maskLen = 32; // 32 bytes
      const md = forge.md.sha256.create();

      const mask = mgf.mgf1(seed, maskLen, md);
      assert.strictEqual(typeof mask, 'string');
      assert.strictEqual(mask.length, maskLen);
    });

    it('should produce the correct mask for an empty seed using SHA‑1 (RFC test vector)', function () {
      // RFC 8017 example: MGF1 with an empty seed and maskLen = hashLen (20 bytes)
      const seed = '';
      const maskLen = 20; // SHA‑1 output size
      const md = forge.md.sha1.create();

      const mask = mgf.mgf1(seed, maskLen, md);
      const maskHex = binToHex(mask);

      // Expected value = SHA‑1('') = da39a3ee5e6b4b0d3255bfef95601890afd80709
      const expectedHex = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
      assert.strictEqual(maskHex, expectedHex);
    });

    it('should return an empty string when maskLen is zero', function () {
      const seed = 'any';
      const maskLen = 0;
      const md = forge.md.sha256.create();

      const mask = mgf.mgf1(seed, maskLen, md);
      assert.strictEqual(mask, '');
    });
  });

  // -------------------------------------------------------------------------
  // Edge‑case and exception handling tests
  // -------------------------------------------------------------------------
  describe('mgf1 – edge cases & error handling', function () {
    it('should truncate mask when maskLen is a non‑integer (e.g., 5.7 → 5)', function () {
      const seed = 'abc';
      const maskLen = 5.7; // non‑integer
      const md = forge.md.sha1.create();

      const mask = mgf.mgf1(seed, maskLen, md);
      assert.strictEqual(mask.length, 5);
    });

    it('should return an empty mask when maskLen is negative', function () {
      const seed = 'abc';
      const maskLen = -10;
      const md = forge.md.sha1.create();

      const mask = mgf.mgf1(seed, maskLen, md);
      assert.strictEqual(mask, '');
    });

    it('should throw when the message‑digest object is missing', function () {
      const seed = 'seed';
      const maskLen = 10;
      assert.throws(() => {
        mgf.mgf1(seed, maskLen, undefined);
      }, /.*md.*is not a function|.*undefined/);
    });

    it('should throw when the message‑digest object does not implement the expected API', function () {
      const seed = 'seed';
      const maskLen = 10;
      const badMd = {}; // missing start(), update(), digest()

      assert.throws(() => {
        mgf.mgf1(seed, maskLen, badMd);
      }, /.*start.*is not a function|.*update.*is not a function/);
    });

    it('should throw when seed is not a string (e.g., Buffer)', function () {
      const seed = Buffer.from('binary-seed');
      const maskLen = 16;
      const md = forge.md.sha256.create();

      assert.throws(() => {
        mgf.mgf1(seed, maskLen, md);
      }, /.*seed.*must be a string/);
    });
  });

  // -------------------------------------------------------------------------
  // Consistency with forge.mgf alias
  // -------------------------------------------------------------------------
  describe('module export aliasing', function () {
    it('forge.mgf.mgf1 should be the same function as mgf.mgf1', function () {
      assert.strictEqual(forge.mgf.mgf1, mgf.mgf1);
    });
  });
});
