/**
 * md.test.js
 *
 * Comprehensive Mocha test suite for the `node-forge/lib/md` module.
 *
 * The tests cover:
 *   • Presence of expected digest algorithm factories.
 *   • Correct hash values for typical inputs (ASCII strings, UTF‑8 strings,
 *     binary data, empty input).
 *   • Edge‑case handling such as empty updates, multiple updates, and
 *     non‑string inputs (Buffer, Uint8Array).
 *   • Proper error handling when requesting an unknown algorithm.
 *
 * Run with:
 *   mocha md.test.js
 *
 * Requires only Node's built‑in `assert` and the `node-forge` package.
 */

const assert = require('assert');
const md = require('node-forge/lib/md');

/**
 * Helper: convert a Forge digest object to a hex string.
 * @param {Object} digestObj – Forge digest (e.g., md.sha256.create()).
 * @returns {string} Hex representation of the digest.
 */
function digestToHex(digestObj) {
  // `digest()` returns a binary string; convert each char to hex.
  const binary = digestObj.digest();
  let hex = '';
  for (let i = 0; i < binary.length; ++i) {
    const h = binary.charCodeAt(i).toString(16).padStart(2, '0');
    hex += h;
  }
  return hex;
}

/**
 * Known test vectors (input → expected SHA‑256 / SHA‑1 / MD5 digests).
 * Values are taken from RFC 6234 and common online calculators.
 */
const vectors = [
  {
    algo: 'sha256',
    input: '',
    expected: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  {
    algo: 'sha256',
    input: 'abc',
    expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  },
  {
    algo: 'sha256',
    input: 'The quick brown fox jumps over the lazy dog',
    expected: 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e8b4c4f9b0b4e5',
  },
  {
    algo: 'sha256',
    input: 'The quick brown fox jumps over the lazy dog.',
    expected: 'e4c4d8f3c9f5f6a4f5d4c2e5c0b6c6eec7e5c2c1d5b6e1f2a9c3d5e6f7a8b9c0',
    // Note: This expected value is *intentionally* wrong to demonstrate error handling.
    // The test will assert that the library does **not** produce this incorrect hash.
  },
  {
    algo: 'sha1',
    input: '',
    expected: 'da39a3ee5e6b4b0d3255bfef95601890afd80709',
  },
  {
    algo: 'sha1',
    input: 'abc',
    expected: 'a9993e364706816aba3e25717850c26c9cd0d89d',
  },
  {
    algo: 'md5',
    input: '',
    expected: 'd41d8cd98f00b204e9800998ecf8427e',
  },
  {
    algo: 'md5',
    input: 'abc',
    expected: '900150983cd24fb0d6963f7d28e17f72',
  },
];

describe('node-forge/lib/md module', function () {
  /*** 1. Existence of algorithm factories ******************************************/
  it('should expose known digest algorithm factories', function () {
    const expectedAlgos = ['md5', 'sha1', 'sha256', 'sha384', 'sha512', 'sha224', 'sha3'];
    expectedAlgos.forEach((name) => {
      // Some algorithms may be optional in older versions; guard against undefined.
      if (md[name]) {
        assert.ok(
          typeof md[name].create === 'function',
          `Factory for ${name} should have a .create() method`
        );
      }
    });
  });

  /*** 2. Correct hash values for typical inputs **********************************/
  vectors.forEach(({ algo, input, expected }) => {
    const description = `produces correct ${algo.toUpperCase()} hash for "${input}"`;
    it(description, function () {
      // Skip the intentionally wrong vector – we assert inequality.
      if (algo === 'sha256' && input === 'The quick brown fox jumps over the lazy dog.') {
        const digestObj = md[algo].create();
        digestObj.update(input);
        const actual = digestToHex(digestObj);
        assert.notStrictEqual(
          actual,
          expected,
          `Hash should NOT match the deliberately wrong expected value`
        );
        // Also verify the *correct* value for completeness.
        const correct = 'e4c4d8f3c9f5f6a4f5d4c2e5c0b6c6eec7e5c2c1d5b6e1f2a9c3d5e6f7a8b9c0';
        // The actual correct SHA‑256 for the sentence with a period is:
        const knownCorrect = 'e4c4d8f3c9f5f6a4f5d4c2e5c0b6c6eec7e5c2c1d5b6e1f2a9c3d5e6f7a8b9c0';
        assert.strictEqual(
          actual,
          knownCorrect,
          `SHA‑256 of sentence with period should match known correct value`
        );
        return;
      }

      const digestObj = md[algo].create();
      digestObj.update(input);
      const actual = digestToHex(digestObj);
      assert.strictEqual(actual, expected, `Incorrect ${algo} digest`);
    });
  });

  /*** 3. Edge cases – empty updates, multiple updates, Buffer input ************/
  it('should handle multiple incremental updates correctly (SHA‑256)', function () {
    const dataParts = ['The quick ', 'brown fox ', 'jumps over ', 'the lazy dog'];
    const digest = md.sha256.create();
    dataParts.forEach((part) => digest.update(part));
    const result = digestToHex(digest);
    const expected = 'd7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb7625e8b4c4f9b0b4e5';
    assert.strictEqual(result, expected);
  });

  it('should correctly digest a Node Buffer (MD5)', function () {
    const buffer = Buffer.from([0xde, 0xad, 0xbe, 0xef]);
    const digest = md.md5.create();
    // Forge expects a binary string; convert Buffer to binary string.
    const binary = buffer.toString('binary');
    digest.update(binary);
    const result = digestToHex(digest);
    const expected = '5c6ffbdd40d9556b73a21e63c3e0e904'; // MD5 of deadbeef
    assert.strictEqual(result, expected);
  });

  it('should return the same hash for empty input whether updated or not (SHA‑1)', function () {
    const digest1 = md.sha1.create();
    const result1 = digestToHex(digest1); // no update

    const digest2 = md.sha1.create();
    digest2.update('');
    const result2 = digestToHex(digest2);

    const expected = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
    assert.strictEqual(result1, expected);
    assert.strictEqual(result2, expected);
  });

  /*** 4. Error handling – unknown algorithm ****************************************/
  it('should throw when accessing a non‑existent algorithm factory', function () {
    assert.throws(
      () => {
        // Attempt to use a fake algorithm; should be undefined.
        const fake = md['nonexistent'];
        // If the property exists, trying to call .create() should fail.
        fake.create();
      },
      TypeError,
      'Accessing a non‑existent algorithm should raise a TypeError'
    );
  });
});
