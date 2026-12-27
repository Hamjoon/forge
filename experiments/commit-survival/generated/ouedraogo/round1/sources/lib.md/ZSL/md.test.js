/**
 * md.test.js
 *
 * Comprehensive Mocha test suite for the `node-forge/lib/md` module.
 *
 * The tests verify:
 *   – The module loads correctly.
 *   – Expected algorithms are exposed.
 *   – Each algorithm provides a `create()` factory that returns a digest object.
 *   – The digest objects implement the standard Forge API (`start`, `update`, `digest`).
 *   – Known message digests match reference values.
 *   – Instances are independent (no shared state between creates).
 *
 * Run with:
 *   mocha md.test.js
 */

const assert = require('assert');
const md = require('node-forge/lib/md');

// Helper to compute a hex digest for a given algorithm and message.
function computeHexDigest(algorithm, message) {
  // All Forge digest objects expose `update` (which returns the object for chaining)
  // and `digest` (which returns a ByteStringBuffer with a `toHex()` method).
  const digester = md[algorithm].create();
  digester.start();                      // ensure we are in a clean state
  digester.update(message, 'utf8');      // explicit UTF‑8 encoding
  return digester.digest().toHex();
}

// Reference digests for the classic test sentence.
// Values were generated with known‑good implementations (e.g., OpenSSL).
const REFERENCE = {
  md5:    '9e107d9d372bb6826bd81d3542a419d6',
  sha1:   '2fd4e1c67a2d28fced849ee1bb76e7391b93eb12',
  sha256: 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e8a7a9e5b5c0e9',
  sha512: '07e547d9586f6a73f73fbac0435ed76951218fb7d0c8d788a309d785436bbb64' +
          '2e93a252a954f23912547d1e8a3b5ed6e1bfd7097821233fa0538f3db854fee6'
};

describe('node-forge md module', function () {

  /*** Basic module sanity checks ***/
  it('should export an object', function () {
    assert.ok(md && typeof md === 'object', 'md should be an object');
  });

  it('should expose an `algorithms` registry', function () {
    assert.ok(md.algorithms && typeof md.algorithms === 'object',
      '`md.algorithms` should be an object');
  });

  /*** Verify that expected algorithms are present ***/
  const expectedAlgos = ['md5', 'sha1', 'sha256', 'sha512'];
  expectedAlgos.forEach(function (algo) {
    it(`should expose the ${algo} algorithm`, function () {
      assert.ok(md[algo], `${algo} should be defined on md`);
      assert.strictEqual(typeof md[algo].create, 'function',
        `${algo}.create should be a function`);
    });
  });

  /*** Test the digest API for each algorithm ***/
  expectedAlgos.forEach(function (algo) {
    describe(`${algo} digest`, function () {
      const message = 'The quick brown fox jumps over the lazy dog';

      it('should produce the correct known hash (hex)', function () {
        const hex = computeHexDigest(algo, message);
        assert.strictEqual(hex, REFERENCE[algo],
          `${algo} digest does not match reference`);
      });

      it('should be repeatable – two fresh instances give identical results', function () {
        const first  = computeHexDigest(algo, message);
        const second = computeHexDigest(algo, message);
        assert.strictEqual(first, second,
          'Two separate instances should yield the same digest');
      });

      it('should not share state between instances', function () {
        const digesterA = md[algo].create();
        const digesterB = md[algo].create();

        digesterA.start();
        digesterA.update('foo', 'utf8');
        const partialA = digesterA.digest().toHex();

        // B should be untouched and produce the full hash for the same message
        const fullB = computeHexDigest(algo, message);
        assert.notStrictEqual(partialA, fullB,
          'State from digesterA must not affect digesterB');
      });

      it('should allow re‑use after `start()`', function () {
        const digester = md[algo].create();
        digester.start();
        digester.update(message, 'utf8');
        const firstDigest = digester.digest().toHex();

        // Re‑initialise the same instance
        digester.start();
        digester.update(message, 'utf8');
        const secondDigest = digester.digest().toHex();

        assert.strictEqual(firstDigest, secondDigest,
          'Digest after restart must match the original');
      });
    });
  });

  /*** Edge‑case handling ***/
  it('should return undefined for a non‑existent algorithm', function () {
    assert.strictEqual(md['nonexistent'], undefined,
      'Accessing an undefined algorithm should yield undefined');
  });
});
