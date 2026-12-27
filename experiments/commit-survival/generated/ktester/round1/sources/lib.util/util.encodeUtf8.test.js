const assert = require('assert');
const node_forge = require('node-forge');

describe('util.encodeUtf8', function () {
  // No special global setup is required for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper that returns the expected binary‑encoded UTF‑8 string using Node's
   * Buffer API.  Buffer#toString('binary') yields a string where each character
   * code corresponds to a single byte – exactly the format returned by
   * util.encodeUtf8.
   */
  function expectedUtf8Binary(str) {
    return Buffer.from(str, 'utf8').toString('binary');
  }

  it('should encode an empty string to an empty binary string', function () {
    const result = node_forge.util.encodeUtf8('');
    assert.strictEqual(result, '');
  });

  it('should correctly encode plain ASCII strings', function () {
    const ascii = 'The quick brown fox jumps over 13 lazy dogs.';
    const result = node_forge.util.encodeUtf8(ascii);
    const expected = expectedUtf8Binary(ascii);
    assert.strictEqual(result, expected);
  });

  it('should correctly encode a string containing multibyte UTF‑8 characters', function () {
    const str = 'Café ☕️ ✓';
    // Expected binary string using Node's Buffer
    const expected = expectedUtf8Binary(str);
    const result = node_forge.util.encodeUtf8(str);
    assert.strictEqual(result, expected);
  });

  it('should correctly encode characters outside the BMP (e.g., emoji)', function () {
    const emoji = '😀🚀';
    const expected = expectedUtf8Binary(emoji);
    const result = node_forge.util.encodeUtf8(emoji);
    assert.strictEqual(result, expected);
  });

  it('should not mutate the original string', function () {
    const original = 'immutable';
    const copy = original; // keep a reference for later comparison
    node_forge.util.encodeUtf8(original);
    assert.strictEqual(original, copy);
  });

  it('should produce a binary string whose length equals the UTF‑8 byte length', function () {
    const str = '𠜎𠜱𠝹𠱓'; // four Han characters, each 4 bytes in UTF‑8
    const result = node_forge.util.encodeUtf8(str);
    const expectedLength = Buffer.from(str, 'utf8').length;
    assert.strictEqual(result.length, expectedLength);
  });

    it('should satisfy the comprehensive JSON‑driven test suite', function () {
        // Define the cases using real JavaScript values (not the raw JSON payload)
        const cases = [
          {
            description: 'Encode a plain ASCII string – result should be identical to the input.',
            value: 'hello',
            expected: 'hello'
          },
          {
            description: 'Encode an empty string – should return an empty string.',
            value: '',
            expected: ''
          },
          {
            description: 'Encode a single non‑ASCII character (U+2713 CHECK MARK).',
            value: '✓',
            expected: 'â' // result of unescape(encodeURIComponent('✓'))
          },
          {
            description: 'Encode an emoji (U+1F600 GRINNING FACE).',
            value: '😀',
            expected: 'ð' // result of unescape(encodeURIComponent('😀'))
          },
          {
            description: 'Encode an isolated high‑surrogate (invalid UTF‑16).',
            value: '\uD800',
            expectedError: URIError
          },
          {
            description: 'Encode an isolated low‑surrogate (U+DC00).',
            value: '\uDC00',
            expectedError: URIError
          },
          {
            description: 'Pass an object whose toString method throws an Error.',
            value: (function () {
              return {
                toString: function () {
                  throw new Error('toString failure');
                }
              };
            })(),
            expectedError: Error
          },
          {
            description: 'Pass a Symbol value – encodeURIComponent should throw a TypeError.',
            value: Symbol('test'),
            expectedError: TypeError
          }
        ];
    
        cases.forEach(function (tc) {
          if (tc.expectedError) {
            // Expect the call to throw the specified error type
            assert.throws(
              function () {
                node_forge.util.encodeUtf8(tc.value);
              },
              tc.expectedError,
              tc.description
            );
          } else {
            // Normal string result – compare against the expected binary string
            const result = node_forge.util.encodeUtf8(tc.value);
            assert.strictEqual(
              result,
              tc.expected,
              tc.description
            );
          }
        });
      });
});
