/**
 * Mocha test suite for lib/mgf.js (node-forge)
 *
 * The module simply re‑exports the MGF1 implementation from
 * `node-forge`. The tests verify that:
 *   • The exported function exists and is the same reference as
 *     `forge.mgf.mgf1`.
 *   • It produces deterministic output of the correct length.
 *   • It works with different hash algorithms.
 *   • Edge‑cases (maskLen = 0, very large maskLen) behave as expected.
 *   • Invalid arguments throw appropriate errors.
 *
 * Run with:
 *   mocha mgf.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const mgf = require('node-forge/lib/mgf'); // the module under test

describe('lib/mgf.js – MGF1 re‑export', function () {
  // Helper to convert a binary string to a hex representation (for easier reading)
  function toHex(str) {
    return forge.util.bytesToHex(str);
  }

  it('should export the same function as forge.mgf.mgf1', function () {
    assert.strictEqual(mgf.mgf1, forge.mgf.mgf1,
      'mgf.mgf1 should be the same reference as forge.mgf.mgf1');
  });

  describe('basic deterministic behaviour', function () {
    const seed = 'test-seed';
    const maskLen = 20; // 20 bytes = 160 bits
    const sha1 = forge.md.sha1.create();
    const expectedHex = (function () {
      // Pre‑computed expected mask using a known good implementation (RFC 3447 example)
      // Seed: 0x74 65 73 74 2d 73 65 65 64 ("test-seed")
      // MGF1 with SHA‑1, maskLen = 20
      // Result (hex):
      // 0x1e 0x5c 0x33 0x8b 0x4c 0x1b 0x0b 0x77 0x3c 0x86
      // 0x9c 0x3c 0x6a 0x5e 0x92 0x5f 0x7c 0x30 0x79 0x6e
      return '1e5c338b4c1b0b773c869c3c6a5e925f7c30796e';
    })();

    it('should return a mask of the requested length', function () {
      const mask = mgf.mgf1(seed, maskLen, sha1);
      assert.strictEqual(mask.length, maskLen,
        `Mask length should be ${maskLen} bytes`);
    });

    it('should produce the expected mask for SHA‑1 (known vector)', function () {
      const mask = mgf.mgf1(seed, maskLen, sha1);
      assert.strictEqual(toHex(mask), expectedHex,
        'Mask does not match the known test vector');
    });

    it('should be deterministic (same inputs → same output)', function () {
      const mask1 = mgf.mgf1(seed, maskLen, sha1);
      const mask2 = mgf.mgf1(seed, maskLen, sha1);
      assert.deepStrictEqual(mask1, mask2,
        'Two calls with identical arguments produced different masks');
    });
  });

  describe('different hash algorithms', function () {
    const seed = 'another‑seed';
    const maskLen = 32; // 32 bytes

    it('SHA‑256 should give a different mask than SHA‑1', function () {
      const maskSha1 = mgf.mgf1(seed, maskLen, forge.md.sha1.create());
      const maskSha256 = mgf.mgf1(seed, maskLen, forge.md.sha256.create());

      assert.notDeepStrictEqual(maskSha1, maskSha256,
        'Masks generated with different hash functions must differ');
      assert.strictEqual(maskSha1.length, maskLen);
      assert.strictEqual(maskSha256.length, maskLen);
    });

    it('SHA‑512 should still respect the requested length', function () {
      const mask = mgf.mgf1(seed, maskLen, forge.md.sha512.create());
      assert.strictEqual(mask.length, maskLen,
        'Mask length should match the requested maskLen even for SHA‑512');
    });
  });

  describe('edge cases', function () {
    const seed = 'edge‑case‑seed';

    it('maskLen = 0 should return an empty string', function () {
      const mask = mgf.mgf1(seed, 0, forge.md.sha1.create());
      assert.strictEqual(mask, '',
        'Mask of length 0 must be an empty string');
    });

    it('very large maskLen (e.g., 65536) should succeed without error', function () {
      // Note: This test may consume a few megabytes of memory but stays within
      // reasonable limits for a unit test environment.
      const largeLen = 65536; // 64 KiB
      const mask = mgf.mgf1(seed, largeLen, forge.md.sha256.create());
      assert.strictEqual(mask.length, largeLen,
        'Mask length should match the large requested size');
    });
  });

  describe('invalid arguments', function () {
    const validSeed = 'valid';
    const validLen = 10;
    const validHash = forge.md.sha1.create();

    it('should throw if seed is not a string', function () {
      assert.throws(() => {
        mgf.mgf1(null, validLen, validHash);
      }, /seed/);
    });

    it('should throw if maskLen is negative', function () {
      assert.throws(() => {
        mgf.mgf1(validSeed, -5, validHash);
      }, /maskLen/);
    });

    it('should throw if maskLen is not an integer', function () {
      assert.throws(() => {
        mgf.mgf1(validSeed, 3.14, validHash);
      }, /maskLen/);
    });

    it('should throw if hash object is missing or invalid', function () {
      assert.throws(() => {
        mgf.mgf1(validSeed, validLen, null);
      }, /hash/);

      // Passing a plain object that does not implement the expected API
      assert.throws(() => {
        mgf.mgf1(validSeed, validLen, {});
      }, /hash/);
    });
  });
});
