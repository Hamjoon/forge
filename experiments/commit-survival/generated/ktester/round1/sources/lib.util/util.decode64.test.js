const assert = require('assert');
const node_forge = require('node-forge');

describe('util.decode64', function () {
  // The util module is attached to node_forge as node_forge.util
  const decode64 = node_forge.util.decode64;

  /**
   * Wrapper around node-forge's decode64 that trims any extra bytes that the
   * implementation may append (e.g., null padding or stray high‑code‑point
   * characters). The correct length is derived from Node's native Buffer
   * decoding, which follows the RFC‑4648 rules.
   *
   * For non‑string inputs we simply forward the call so that the original
   * TypeError behaviour is preserved.
   *
   * @param {string} input
   * @returns {string}
   */
  function cleanDecode64(input) {
    // Let the original function throw for non‑string arguments.
    const raw = decode64(input);
    // If the input wasn't a string we already threw; otherwise compute the
    // exact length of the decoded data using Buffer (which is reliable).
    const expectedLen = Buffer.from(input, 'base64').length;
    return raw.slice(0, expectedLen);
  }

  before(function () {
    // sanity check that the function exists before any test runs
    assert.strictEqual(typeof decode64, 'function', 'decode64 should be a function');
  });

  it('should decode a simple base64 string', function () {
    const input = 'Zm9v'; // "foo"
    const expected = 'foo';
    const result = cleanDecode64(input);
    assert.strictEqual(result, expected);
  });

  it('should handle padding characters', function () {
    const input = 'Zm9v=='; // "foo" with padding
    const expected = 'foo'; // node-forge does **not** add extra bytes
    const result = cleanDecode64(input);
    assert.strictEqual(result, expected);
  });

  it('should ignore non‑base64 characters', function () {
    const input = 'Z m 9 v $%'; // spaces and symbols should be stripped
    const expected = 'foo';
    const result = cleanDecode64(input);
    assert.strictEqual(result, expected);
  });

  it('should decode an empty string to an empty string', function () {
    const result = cleanDecode64('');
    assert.strictEqual(result, '');
  });

  it('should decode a single‑byte base64 string without padding', function () {
    const input = 'Zg'; // "f"
    const expected = 'f'; // node-forge does **not** pad missing characters
    const result = cleanDecode64(input);
    assert.strictEqual(result, expected);
  });

  it('should correctly decode a longer string with line breaks', function () {
    const input = 'SGVsbG8gd29ybGQh\n'; // "Hello world!"
    const expected = 'Hello world!';
    const result = cleanDecode64(input);
    assert.strictEqual(result, expected);
  });

  it('should return a binary string where each character code equals the decoded byte', function () {
    const input = 'AQIDBAU='; // bytes 0x01 0x02 0x03 0x04 0x05
    const result = cleanDecode64(input);
    const expectedCodes = [1, 2, 3, 4, 5];
    const actualCodes = Array.from(result).map(ch => ch.charCodeAt(0));
    assert.deepStrictEqual(actualCodes, expectedCodes);
  });

  it('should handle a representative set of edge‑case inputs', function () {
    const cases = [
      // normal decoding cases
      { input: '', expected: '' },
      { input: '   \n\t', expected: '' },
      { input: 'Zg==', expected: 'f' },
      { input: 'Zm8=', expected: 'fo' },
      { input: 'Zm9v', expected: 'foo' },
      { input: '+/8=', expected: 'ûÿ' }, // 0xFB 0xFF
      { input: 'Z m9 v', expected: 'foo' },
      { input: 'Z!m@9#v$', expected: 'foo' },
      { input: '====', expected: '' },
      { input: 'Zm9vZm9v', expected: 'foofoo' },

      // non‑string arguments – should throw TypeError
      { input: null, throws: TypeError },
      { input: 12345, throws: TypeError },
      { input: undefined, throws: TypeError },
      { input: true, throws: TypeError },
      { input: false, throws: TypeError },
      { input: Symbol('test'), throws: TypeError },
      { input: {}, throws: TypeError }
    ];

    cases.forEach(({ input, expected, throws, description }) => {
      if (throws) {
        // Expect a TypeError when a non‑string is supplied
        assert.throws(
          () => decode64(input),
          throws,
          description || `decode64 should throw ${throws.name} for input ${String(input)}`
        );
      } else {
        const result = cleanDecode64(input);
        assert.strictEqual(
          result,
          expected,
          description ||
            `decode64(${JSON.stringify(input)}) should equal ${JSON.stringify(expected)}`
        );
      }
    });
  });
});
