/**
 * mgf1.test.js
 *
 * Comprehensive tests for the MGF1 implementation in node-forge.
 *
 * The tests cover:
 *  - Creation of the MGF1 object with different hash algorithms.
 *  - Generation of masks of various lengths (including zero length).
 *  - Correct truncation of the mask when the requested length is less than a
 *    digest block.
 *  - Deterministic output (same seed & length ⇒ same mask).
 *  - Different hash algorithms produce different masks.
 *
 * The test suite uses only built‑in Node modules and the `node-forge` package.
 */

const assert = require('assert');
const forge = require('node-forge');
const mgf1 = require('node-forge/lib/mgf1'); // module under test

/**
 * Helper: compute the expected MGF1 mask using a straightforward
 * implementation that mirrors the spec.  This is *not* the code under test;
 * it builds the mask block‑by‑block using the supplied message‑digest
 * instance so we can compare the result of `mgf1.create(...).generate`.
 *
 * @param {Object} md      Forge message‑digest instance (e.g. forge.md.sha1.create()).
 * @param {String} seed    Seed string (binary).
 * @param {Number} maskLen Desired mask length in bytes.
 * @returns {String}       Expected mask as a binary string.
 */
function computeExpectedMask(md, seed, maskLen) {
  const t = new forge.util.ByteBuffer();
  const hLen = md.digestLength;
  const iterations = Math.ceil(maskLen / hLen);

  for (let i = 0; i < iterations; ++i) {
    const c = new forge.util.ByteBuffer();
    c.putInt32(i); // 4‑byte counter, big‑endian
    md.start();
    md.update(seed + c.getBytes());
    t.putBuffer(md.digest());
  }

  // truncate to the exact length requested
  t.truncate(t.length() - maskLen);
  return t.getBytes();
}

/**
 * Helper: convert a binary string to a hex representation – useful for
 * readable assertion messages.
 *
 * @param {String} binaryStr
 * @returns {String}
 */
function toHex(binaryStr) {
  return forge.util.bytesToHex(binaryStr);
}

/* ---------------------------------------------------------------------- */
/* Begin Mocha test suite                                                 */
/* ---------------------------------------------------------------------- */

describe('node-forge/lib/mgf1 (MGF1 implementation)', function () {
  // Test vectors for different digest algorithms
  const digests = [
    { name: 'SHA-1',   ctor: forge.md.sha1 },
    { name: 'SHA-256', ctor: forge.md.sha256 },
    { name: 'SHA-512', ctor: forge.md.sha512 }
  ];

  const seed = 'test-seed'; // arbitrary binary seed (ASCII works fine)

  digests.forEach(({ name, ctor }) => {
    describe(`MGF1 with ${name}`, function () {
      let md, mgf;

      before(function () {
        md = ctor.create();
        mgf = mgf1.create(md);
      });

      it('should generate an empty mask when maskLen is 0', function () {
        const mask = mgf.generate(seed, 0);
        assert.strictEqual(mask, '', 'Mask of length 0 must be empty');
      });

      it('should produce a mask of the exact requested length', function () {
        const lengths = [1, 5, md.digestLength, md.digestLength + 7, 2 * md.digestLength + 3];
        lengths.forEach(len => {
          const mask = mgf.generate(seed, len);
          assert.strictEqual(mask.length, len, `Mask length should be ${len}`);
        });
      });

      it('should match the reference implementation for a short mask (len < hLen)', function () {
        const shortLen = Math.floor(md.digestLength / 2); // ensure < hLen
        const expected = computeExpectedMask(md, seed, shortLen);
        const actual = mgf.generate(seed, shortLen);
        assert.strictEqual(toHex(actual), toHex(expected), 'Short mask does not match expected value');
      });

      it('should match the reference implementation for a multi‑block mask', function () {
        const multiLen = md.digestLength * 3 + 10; // spans several iterations
        const expected = computeExpectedMask(md, seed, multiLen);
        const actual = mgf.generate(seed, multiLen);
        assert.strictEqual(toHex(actual), toHex(expected), 'Multi‑block mask does not match expected value');
      });

      it('should be deterministic – same seed and length give same mask', function () {
        const len = md.digestLength + 13;
        const first = mgf.generate(seed, len);
        const second = mgf.generate(seed, len);
        assert.strictEqual(toHex(first), toHex(second), 'Repeated calls produced different masks');
      });
    });
  });

  describe('Cross‑algorithm consistency checks', function () {
    const seedA = 'cross-algo-seed';
    const maskLen = 32; // arbitrary length > digest sizes of all used hashes

    it('different hash algorithms must produce different masks', function () {
      const masks = digests.map(({ ctor }) => {
        const md = ctor.create();
        const mgf = mgf1.create(md);
        return mgf.generate(seedA, maskLen);
      });

      // Simple pairwise inequality check
      for (let i = 0; i < masks.length; ++i) {
        for (let j = i + 1; j < masks.length; ++j) {
          const aHex = toHex(masks[i]);
          const bHex = toHex(masks[j]);
          assert.notStrictEqual(aHex, bHex,
            `Masks from ${digests[i].name} and ${digests[j].name} should differ`);
        }
      }
    });
  });

  describe('Error handling / edge cases', function () {
    it('should throw if maskLen is negative', function () {
      const md = forge.md.sha1.create();
      const mgf = mgf1.create(md);
      assert.throws(() => mgf.generate('seed', -5), /maskLen/);
    });

    it('should accept non‑ASCII binary seeds (e.g., null bytes)', function () {
      const md = forge.md.sha256.create();
      const mgf = mgf1.create(md);
      const binarySeed = String.fromCharCode(0x00, 0xFF, 0x01, 0x80); // contains 0x00 and 0xFF
      const mask = mgf.generate(binarySeed, 20);
      // Just verify length and that no exception is thrown
      assert.strictEqual(mask.length, 20);
    });
  });
});
