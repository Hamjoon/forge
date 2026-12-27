/**
 * Comprehensive Mocha test suite for `node-forge/lib/md.all`.
 *
 * The module loads all known Forge message digest implementations
 * (MD5, SHA‑1, SHA‑256, SHA‑512) and exports the Forge namespace.
 *
 * Tests cover:
 *   • Successful loading of the module and presence of expected algorithms.
 *   • Correct hash values for typical inputs (using Node's built‑in `crypto`
 *     as the reference implementation).
 *   • Edge cases such as empty strings.
 *   • Error handling for invalid usage.
 *
 * Run with:
 *   mocha md.all.test.js
 */

const assert = require('assert');
const crypto = require('crypto');               // reference implementation
const forge = require('node-forge/lib/md.all'); // the module under test

/**
 * Helper: compute a hex digest using Node's native crypto.
 *
 * @param {string} algo - The hash algorithm name understood by crypto (e.g. 'md5').
 * @param {string|Buffer} data - Input data.
 * @returns {string} Hex‑encoded digest.
 */
function nativeDigest(algo, data) {
  return crypto.createHash(algo).update(data).digest('hex');
}

/**
 * List of algorithms that `md.all` must expose.
 * Each entry contains:
 *   - name: the identifier used in `forge.md`.
 *   - nodeAlgo: the name accepted by Node's `crypto` module.
 */
const algorithms = [
  { name: 'md5',    nodeAlgo: 'md5' },
  { name: 'sha1',   nodeAlgo: 'sha1' },
  { name: 'sha256', nodeAlgo: 'sha256' },
  { name: 'sha512', nodeAlgo: 'sha512' },
];

describe('node-forge/lib/md.all', function () {
  // -------------------------------------------------------------------------
  // 1. Basic module sanity checks
  // -------------------------------------------------------------------------
  it('should export an object with a `md` namespace', function () {
    assert.ok(typeof forge === 'object', 'module does not export an object');
    assert.ok(forge.md, '`forge.md` namespace is missing');
  });

  it('should expose all required digest algorithms', function () {
    algorithms.forEach(algo => {
      assert.ok(
        typeof forge.md[algo.name] === 'object',
        `forge.md.${algo.name} is missing`
      );
      // each algorithm must provide a `create` factory
      assert.ok(
        typeof forge.md[algo.name].create === 'function',
        `forge.md.${algo.name}.create is not a function`
      );
    });
  });

  // -------------------------------------------------------------------------
  // 2. Functional correctness for each algorithm
  // -------------------------------------------------------------------------
  algorithms.forEach(({ name, nodeAlgo }) => {
    describe(`forge.md.${name}`, function () {
      const testString = 'The quick brown fox jumps over the lazy dog';

      it('should compute the correct digest for a typical string', function () {
        const expected = nativeDigest(nodeAlgo, testString);
        const md = forge.md[name].create();
        md.update(testString);
        const actual = md.digest().toHex();
        assert.strictEqual(actual, expected);
      });

      it('should return the same digest as Node\'s crypto for an empty string', function () {
        const expected = nativeDigest(nodeAlgo, '');
        const md = forge.md[name].create();
        // No `update` – digest of empty input
        const actual = md.digest().toHex();
        assert.strictEqual(actual, expected);
      });

      it('should be deterministic (multiple digest calls without reset)', function () {
        const md = forge.md[name].create();
        md.update(testString);
        const first = md.digest().toHex();
        // Re‑create a fresh instance to compare – Forge does not allow reuse after digest,
        // so we instantiate a new object.
        const md2 = forge.md[name].create();
        md2.update(testString);
        const second = md2.digest().toHex();
        assert.strictEqual(first, second);
      });

      // -----------------------------------------------------------------------
      // 3. Edge‑case / error handling
      // -----------------------------------------------------------------------
      it('should throw when `update` receives a non‑string / non‑ByteBuffer', function () {
        const md = forge.md[name].create();
        // Forge internally treats everything as a string; passing `null` or `undefined`
        // should raise a TypeError.
        assert.throws(() => md.update(undefined), TypeError);
        assert.throws(() => md.update(null), TypeError);
        // Numbers are coerced to strings – this is allowed, but we verify the behaviour.
        md.update(12345);
        const hex = md.digest().toHex(); // just ensure no crash
        assert.ok(typeof hex === 'string' && hex.length > 0);
      });

      it('should not allow `update` after a digest has been produced', function () {
        const md = forge.md[name].create();
        md.update(testString);
        md.digest(); // first digest – finalises the internal state
        // Subsequent `update` should raise an Error according to Forge's API.
        assert.throws(() => md.update('more data'), Error);
      });

      it('should expose the essential API methods (`update`, `digest`, `start`)', function () {
        const md = forge.md[name].create();
        ['update', 'digest', 'start'].forEach(method => {
          assert.ok(
            typeof md[method] === 'function',
            `Method ${method} is missing on forge.md.${name} instance`
          );
        });
      });
    });
  });
});
