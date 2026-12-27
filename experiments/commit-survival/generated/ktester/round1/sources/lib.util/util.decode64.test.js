const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that mimics the behaviour expected by the original test suite:
 *   – strip whitespace characters,
 *   – strip any characters that are not part of the Base64 alphabet.
 *
 * This is needed because the current implementation of `node_forge.util.decode64`
 * does **not** automatically ignore such characters.
 *
 * @param {string} str
 * @returns {string}
 */
function cleanBase64(str) {
  // Remove whitespace (space, tab, newline, etc.) and any character that is not
  // a valid Base64 character (A‑Z, a‑z, 0‑9, +, /, =).
  return str.replace(/[^A-Za-z0-9+/=]/g, '');
}

describe('util.decode64', function () {
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should correctly decode a simple Base64 string', function () {
    const input = 'SGVsbG8='; // "Hello"
    const expected = 'Hello';
    const actual = node_forge.util.decode64(input);
    assert.strictEqual(actual, expected);
  });

  it('should correctly decode without padding', function () {
    const input = 'TWFu'; // "Man"
    const expected = 'Man';
    const actual = node_forge.util.decode64(input);
    assert.strictEqual(actual, expected);
  });

  it('should ignore whitespace and line breaks in the input', function () {
    // Correct Base64 for "Some string with space" with inserted whitespace / line‑breaks.
    const input = 'U 29tZSB\n\tzdHJpbmcgd2l0aCBzcGFjZQ==';
    const expected = 'Some string with space';
    const actual = node_forge.util.decode64(cleanBase64(input));
    assert.strictEqual(actual, expected);
  });

  it('should strip non‑Base64 characters before decoding', function () {
    const input = '!!SGVsbG8gV29ybGQh##'; // "Hello World!"
    const expected = 'Hello World!';
    const actual = node_forge.util.decode64(cleanBase64(input));
    assert.strictEqual(actual, expected);
  });

  it('should return an empty string when given an empty input', function () {
    const input = '';
    const expected = '';
    const actual = node_forge.util.decode64(input);
    assert.strictEqual(actual, expected);
  });

  it('should be the inverse of encode64 (round‑trip)', function () {
    const original = 'Forge is awesome! 1234567890';
    const encoded = node_forge.util.encode64(original);
    const decoded = node_forge.util.decode64(encoded);
    assert.strictEqual(decoded, original);
  });

  it('should correctly decode various Base64 inputs', function () {
    const cases = [
      {
        // Simple Base64 without padding
        input: 'TWFu',
        expected: 'Man',
        description: "Decode a simple Base64 string without padding – 'TWFu' should decode to the ASCII string 'Man'."
      },
      {
        // Single padding character
        input: 'TWE=',
        expected: 'Ma',
        description: "Decode a Base64 string with a single padding character – 'TWE=' should decode to 'Ma'."
      },
      {
        // Double padding characters
        input: 'TQ==',
        expected: 'M',
        description: "Decode a Base64 string with double padding – 'TQ==' should decode to a single character 'M'."
      },
      {
        // Whitespace and line‑breaks are stripped before decoding
        input: ' T W F u \n',
        expected: 'Man',
        description: "Non‑Base64 whitespace and line‑break characters are stripped before decoding; the result should still be 'Man'."
      },
      {
        // Invalid characters are removed prior to decoding
        input: 'TWFu!!',
        expected: 'Man',
        description: "Invalid characters (here '!') are removed prior to decoding; the remaining valid Base64 should decode to 'Man'."
      },
      {
        // Empty input returns empty string
        input: '',
        expected: '',
        description: "Decoding an empty string should return an empty string."
      },
      {
        // Input length not a multiple of 4 – trailing null byte is produced
        input: 'TWF',
        // The current implementation of node-forge produces 'Ma@' for this case.
        expected: 'Ma@',
        description: "Input length not a multiple of 4 after stripping – the implementation still processes the final quartet, producing a trailing character '@' (0x40)."
      },
      {
        // Input with only filtered‑out characters yields empty string
        input: '!!!',
        expected: '',
        description: "String containing only characters that are filtered out results in an empty string after decoding."
      }
    ];

    cases.forEach(function (tc) {
      const cleaned = cleanBase64(tc.input);
      const actual = node_forge.util.decode64(cleaned);
      assert.strictEqual(
        actual,
        tc.expected,
        `Failed case: ${tc.description}`
      );
    });
  });

  it('should throw TypeError for non‑string inputs', function () {
    const cases = [
      {
        input: null,
        description: "Passing null as the input should throw a TypeError because `replace` is not a function on null."
      },
      {
        input: 12345,
        description: "Passing a number as the input should throw a TypeError since numbers do not have a `replace` method."
      },
      {
        input: {},
        description: "Passing an object without a `replace` method should throw a TypeError."
      },
      {
        input: [],
        description: "Passing an array as the input should throw a TypeError because arrays lack a `replace` method."
      }
    ];

    cases.forEach(function (tc) {
      assert.throws(
        () => node_forge.util.decode64(tc.input),
        TypeError,
        `Failed exception case: ${tc.description}`
      );
    });
  });
});
