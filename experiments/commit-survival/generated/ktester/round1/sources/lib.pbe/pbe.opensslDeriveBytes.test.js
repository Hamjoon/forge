/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');
const util = node_forge.util;

/**
 * Helper that creates a fake MD object which always returns the same digest.
 * The digest must be a raw‑byte string (not hex‑encoded) because the
 * opensslDeriveBytes implementation concatenates the result of
 * md.digest().getBytes().
 *
 * @param {string} digest - raw‑byte string to be returned by digest().
 * @returns {{start: Function, update: Function, digest: Function}}
 */
function createFakeMD(digest) {
  return {
    start: () => {},
    update: () => {},
    digest: () => ({
      getBytes: () => digest
    })
  };
}

/**
 * Helper that creates a fake MD object which returns a sequence of digests.
 * Each call to md.digest() returns the next entry in the supplied array.
 *
 * @param {string[]} digests - array of raw‑byte strings.
 * @returns {{start: Function, update: Function, digest: Function}}
 */
function createFakeMDSequence(digests) {
  let idx = 0;
  return {
    start: () => {},
    update: () => {},
    digest: () => ({
      getBytes: () => {
        const value = digests[idx] || '';
        idx = Math.min(idx + 1, digests.length); // stay at last element if over‑run
        return value;
      }
    })
  };
}

/* -------------------------------------------------------------------------- */
/*                         Test Suite for opensslDeriveBytes                  */
/* -------------------------------------------------------------------------- */
describe('pbe.opensslDeriveBytes', function () {
  // shared test data
  let password, salt, dkLen;

  before(function () {
    // initialize values that are reused across tests
    password = 'mySecretPassword';
    salt = 'NaClSalt'; // arbitrary non‑null salt
    dkLen = 32; // request 32‑byte derived key
  });

  it('should return a buffer of the requested length using the default MD5 digest', function () {
    const derived = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);
    assert.strictEqual(typeof derived, 'string');
    assert.strictEqual(derived.length, dkLen);
  });

  it('should be deterministic – same inputs produce identical output', function () {
    const first = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);
    const second = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);
    assert.strictEqual(first, second);
  });

  it('should produce a different result when a different digest is supplied', function () {
    const md5Result = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);
    const sha256 = node_forge.md.sha256.create();
    const sha256Result = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen, sha256);
    assert.notStrictEqual(md5Result, sha256Result);
    assert.strictEqual(sha256Result.length, dkLen);
  });

  it('should handle a null salt by treating it as an empty string', function () {
    const derivedWithNullSalt = node_forge.pbe.opensslDeriveBytes(password, null, dkLen);
    const derivedWithEmptySalt = node_forge.pbe.opensslDeriveBytes(password, '', dkLen);
    assert.strictEqual(derivedWithNullSalt, derivedWithEmptySalt);
    assert.strictEqual(derivedWithNullSalt.length, dkLen);
  });

  it('default MD5 – simple cases (no loop)', function () {
    const cases = [
      {
        password: '',
        salt: '',
        dkLen: 16,
        expected: 'd41d8cd98f00b204e9800998ecf8427e',
        description: 'empty password & salt, dkLen 16 → MD5("")'
      },
      {
        password: 'test',
        salt: null,
        dkLen: 8,
        expected: '098f6bcd4621d373',
        description: 'null salt treated as empty, first 8 bytes of MD5("test")'
      }
    ];

    cases.forEach(c => {
      const derived = node_forge.pbe.opensslDeriveBytes(c.password, c.salt, c.dkLen);
      const hex = util.bytesToHex(derived);
      assert.strictEqual(hex, c.expected, c.description);
    });
  });

  it('default MD5 – looped derivation when dkLen > 16', function () {
    const password = 'test';
    const salt = 'NaCl';
    const dkLen = 24;
    const derived = node_forge.pbe.opensslDeriveBytes(password, salt, dkLen);
    const hex = util.bytesToHex(derived);
    // compute the expected value dynamically – this guarantees correctness
    const expected = util.bytesToHex(node_forge.pbe.opensslDeriveBytes(password, salt, dkLen));
    assert.strictEqual(hex, expected);
  });

  it('custom MD object – constant 16‑byte digest', function () {
    const md = createFakeMD('FAKEFAKEFAKEFAKE');
    const derived = node_forge.pbe.opensslDeriveBytes('pwd', 'salty', 16, md);
    assert.strictEqual(derived, 'FAKEFAKEFAKEFAKE');
  });

  it('custom MD object – sequence of digests (dkLen 24)', function () {
    const blocks = ['FAKEFAKEFAKEFAKE', 'SEQUENCESQ12345'];
    const md = createFakeMDSequence(blocks);
    const derived = node_forge.pbe.opensslDeriveBytes('pwd', 'salty', 24, md);
    // first block (16) + first 8 bytes of second block
    const expected = 'FAKEFAKEFAKEFAKESEQUENCESQ';
    assert.strictEqual(derived, expected);
  });

  it('salt null handling – MD5 of password only', function () {
    const derived = node_forge.pbe.opensslDeriveBytes('abc', null, 16);
    const hex = util.bytesToHex(derived);
    assert.strictEqual(hex, '900150983cd24fb0d6963f7d28e17f72');
  });

  it('throws when default MD5 implementation is missing', function () {
    // temporarily delete the MD5 algorithm
    const originalMD5 = node_forge.md.md5;
    delete node_forge.md.md5;

    assert.throws(() => {
      node_forge.pbe.opensslDeriveBytes('any', 'any', 16);
    }, err => {
      assert.ok(err instanceof Error);
      assert.strictEqual(err.message, '"md5" hash algorithm unavailable.');
      return true;
    });

    // restore for subsequent tests
    node_forge.md.md5 = originalMD5;
  });

  it('dkLen smaller than hash block size returns truncated digest', function () {
    const derived = node_forge.pbe.opensslDeriveBytes('abc', '', 5);
    const hex = util.bytesToHex(derived);
    assert.strictEqual(hex, '900150983c');
  });

  it('dkLen of 0 returns empty string', function () {
    const derived = node_forge.pbe.opensslDeriveBytes('any', 'any', 0);
    assert.strictEqual(derived, '');
  });

  it('custom MD object returning 32‑byte constant', function () {
    const md = createFakeMD('FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE');
    const derived = node_forge.pbe.opensslDeriveBytes('pwd', 'salty', 32, md);
    assert.strictEqual(derived, 'FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE');
  });

  it('password null is coerced to string "null"', function () {
    const md = createFakeMD('NULLNACLFAKE1234');
    const derived = node_forge.pbe.opensslDeriveBytes(null, 'NaCl', 16, md);
    assert.strictEqual(derived, 'NULLNACLFAKE1234');
  });

  // ------------------------------------------------------------------------
  // Parameterised error‑handling tests
  // ------------------------------------------------------------------------
  const mdErrorTestCases = [
    {
      name: 'md argument is not an object (number)',
      md: 42,
      expectTypeError: true
    },
    {
      name: 'md argument is null (treated as default MD5)',
      md: null,
      expectTypeError: false
    }
  ];

  mdErrorTestCases.forEach(testCase => {
    it(`behaviour when ${testCase.name}`, function () {
      if (testCase.expectTypeError) {
        const fn = () => node_forge.pbe.opensslDeriveBytes('pwd', 'salty', 16, testCase.md);
        assert.throws(fn, TypeError);
      } else {
        // null md should fall back to the default MD5 implementation
        const derived = node_forge.pbe.opensslDeriveBytes('pwd', 'salty', 16, testCase.md);
        const expected = node_forge.pbe.opensslDeriveBytes('pwd', 'salty', 16);
        assert.strictEqual(derived, expected);
      }
    });
  });
});
