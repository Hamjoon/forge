/**
 * md.all.test.js
 *
 * Comprehensive tests for the `node-forge/lib/md.all` module.
 *
 * The module loads all known message‑digest implementations (MD5, SHA‑1,
 * SHA‑256, SHA‑512) and re‑exports the `md` namespace from `node-forge/lib/md`.
 *
 * These tests verify that:
 *   1. All expected digest algorithms are present after requiring the module.
 *   2. Each algorithm can be instantiated via its `create()` method.
 *   3. The digests of known test vectors match the official specifications.
 *   4. Incremental updates (multiple `update()` calls) produce the same result
 *      as a single update with the concatenated message.
 *   5. The output length of each digest matches the algorithm’s specification.
 *
 * Run with Mocha:
 *   $ mocha md.all.test.js
 */

const assert = require('assert');
const md_all = require('node-forge/lib/md.all');   // the module under test
const util = require('node-forge/lib/util');       // for bytes↔hex conversion

/**
 * Helper: compute a hexadecimal digest for a given algorithm and message.
 *
 * @param {Object} algo - The algorithm object (e.g., md_all.sha256).
 * @param {string} msg  - The input message (UTF‑8 string).
 * @returns {string} Hexadecimal representation of the digest.
 */
function hexDigest(algo, msg) {
  const md = algo.create();
  md.update(msg, 'utf8');          // explicit UTF‑8 encoding
  const bytes = md.digest().getBytes();
  return util.bytesToHex(bytes);
}

/**
 * Known test vectors (message → expected hex digests).
 *
 * Sources: RFC‑1321 (MD5), RFC‑3174 (SHA‑1), NIST FIPS‑180‑4 (SHA‑256/512).
 */
const vectors = {
  md5: {
    '': 'd41d8cd98f00b204e9800998ecf8427e',
    'The quick brown fox jumps over the lazy dog':
      '9e107d9d372bb6826bd81d3542a419d6',
  },
  sha1: {
    '': 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
    'The quick brown fox jumps over the lazy dog':
      '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
  },
  sha256: {
    '': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    'The quick brown fox jumps over the lazy dog':
      'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e0c6f5afc5b3c8',
  },
  sha512: {
    '': 'cf83e1357eefb8bdf1542850d66d8007d620e4050b5715dc83f4a921d36ce9ce' +
        '47d0d13c5d85f2b0ff8318d2877eec2f63b931bd47417a81a538327af927da3e',
    'The quick brown fox jumps over the lazy dog':
      '07e547d9586f6a73f73fbac0435ed76951218fb7d0c8d788a309d785436bbb64' +
      '2e93a252a954f23912547d1e8a3b5ed6e1bfd7097821233fa0538f3db854fee6',
  },
};

/**
 * Mapping from algorithm name to the exported object on `md_all`.
 */
const algoMap = {
  md5: md_all.md5,
  sha1: md_all.sha1,
  sha256: md_all.sha256,
  sha512: md_all.sha512,
};

describe('node-forge/lib/md.all', function () {
  // -------------------------------------------------------------------------
  // 1. Presence of all expected algorithms
  // -------------------------------------------------------------------------
  it('should expose md5, sha1, sha256 and sha512 objects', function () {
    Object.keys(algoMap).forEach((name) => {
      assert.ok(
        typeof algoMap[name] === 'object' && typeof algoMap[name].create === 'function',
        `md_all should have a ${name} object with a create() method`
      );
    });
  });

  // -------------------------------------------------------------------------
  // 2. Verify digest lengths (in bytes) for each algorithm
  // -------------------------------------------------------------------------
  it('should produce digests of correct byte length', function () {
    const expectedLengths = {
      md5: 16,
      sha1: 20,
      sha256: 32,
      sha512: 64,
    };

    Object.entries(algoMap).forEach(([name, algo]) => {
      const md = algo.create();
      md.update('test');
      const digestBytes = md.digest().getBytes();
      assert.strictEqual(
        digestBytes.length,
        expectedLengths[name],
        `${name} digest length should be ${expectedLengths[name]} bytes`
      );
    });
  });

  // -------------------------------------------------------------------------
  // 3. Validate known test vectors for each algorithm
  // -------------------------------------------------------------------------
  Object.entries(vectors).forEach(([algoName, cases]) => {
    describe(`${algoName.toUpperCase()} known vectors`, function () {
      const algo = algoMap[algoName];
      Object.entries(cases).forEach(([msg, expectedHex]) => {
        it(`should hash "${msg}" correctly`, function () {
          const actualHex = hexDigest(algo, msg);
          assert.strictEqual(
            actualHex,
            expectedHex,
            `${algoName} digest mismatch for message "${msg}"`
          );
        });
      });
    });
  });

  // -------------------------------------------------------------------------
  // 4. Incremental update test – multiple calls to update()
  // -------------------------------------------------------------------------
  it('should produce identical digests when using incremental updates', function () {
    const message = 'The quick brown fox jumps over the lazy dog';
    const parts = ['The quick ', 'brown fox ', 'jumps over ', 'the lazy dog'];

    Object.entries(algoMap).forEach(([name, algo]) => {
      // Single‑call version (baseline)
      const baseline = hexDigest(algo, message);

      // Incremental version
      const md = algo.create();
      parts.forEach((p) => md.update(p, 'utf8'));
      const incrementalHex = util.bytesToHex(md.digest().getBytes());

      assert.strictEqual(
        incrementalHex,
        baseline,
        `${name}: incremental update produced a different digest`
      );
    });
  });
});
