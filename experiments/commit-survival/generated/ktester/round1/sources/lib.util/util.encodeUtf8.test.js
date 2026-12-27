const assert = require('assert');
const node_forge = require('node-forge');

describe('util.encodeUtf8', function () {
  // No special global setup is required for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  /**
   * Helper that returns the expected UTF‑8 binary‑encoded string using Node's
   * Buffer API. The Buffer is created from the original Unicode string with
   * UTF‑8 encoding, then converted to a binary string where each character
   * represents one byte (the same format that forge.encodeUtf8 returns).
   */
  function expectedBinaryUtf8(str) {
    // Buffer#toString('binary') yields a string whose char codes are the raw
    // byte values (0‑255). This matches the representation used by forge.
    return Buffer.from(str, 'utf8').toString('binary');
  }

  it('should correctly encode an empty string', function () {
    const input = '';
    const encoded = node_forge.util.encodeUtf8(input);
    const expected = expectedBinaryUtf8(input);
    assert.strictEqual(encoded, expected);
    // round‑trip check
    assert.strictEqual(node_forge.util.decodeUtf8(encoded), input);
  });

  it('should correctly encode ASCII characters', function () {
    const input = 'The quick brown fox jumps over 13 lazy dogs.';
    const encoded = node_forge.util.encodeUtf8(input);
    const expected = expectedBinaryUtf8(input);
    assert.strictEqual(encoded, expected);
    // round‑trip check
    assert.strictEqual(node_forge.util.decodeUtf8(encoded), input);
  });

  it('should correctly encode Latin‑1 characters (code points 0‑255)', function () {
    const input = 'Café naïve façade – résumé';
    const encoded = node_forge.util.encodeUtf8(input);
    const expected = expectedBinaryUtf8(input);
    assert.strictEqual(encoded, expected);
    // round‑trip check
    assert.strictEqual(node_forge.util.decodeUtf8(encoded), input);
  });

  it('should correctly encode multi‑byte Unicode characters', function () {
    const input = '✓ ✔ ✕ ☃ 𠜎 𝄞';
    const encoded = node_forge.util.encodeUtf8(input);
    const expected = expectedBinaryUtf8(input);
    assert.strictEqual(encoded, expected);
    // round‑trip check
    assert.strictEqual(node_forge.util.decodeUtf8(encoded), input);
  });

  it('should correctly encode emoji (4‑byte UTF‑8 sequences)', function () {
    const input = '😀 😃 😄 😁';
    const encoded = node_forge.util.encodeUtf8(input);
    const expected = expectedBinaryUtf8(input);
    assert.strictEqual(encoded, expected);
    // round‑trip check
    assert.strictEqual(node_forge.util.decodeUtf8(encoded), input);
  });

  it('should be reversible: encodeUtf8 → decodeUtf8 returns original string', function () {
    const inputs = [
      '',
      'simple',
      'Café',
      'Привет мир',          // Cyrillic
      'こんにちは世界',       // Japanese
      '😀🐍🚀',               // Emoji
      '𐍈𐍉𐍊'                // Characters outside BMP
    ];

    inputs.forEach(str => {
      const encoded = node_forge.util.encodeUtf8(str);
      const decoded = node_forge.util.decodeUtf8(encoded);
      assert.strictEqual(decoded, str, `Round‑trip failed for "${str}"`);
    });
  });

    it('test_encodeUtf8 – JSON driven cases', function () {
        const cases = [
          {
            "input": [
              {
                "parameter": "str",
                "value": "\"Hello, World!\""
              }
            ],
            "expected": "\"Hello, World!\"",
            "description": "Encode a plain ASCII string – the UTF‑8 binary representation is identical to the original characters."
          },
          {
            "input": [
              {
                "parameter": "str",
                "value": "\"✓\""
              }
            ],
            "expected": "String.fromCharCode(0xE2,0x9C,0x93)",
            "description": "Encode a Unicode character (check‑mark). The function should return a binary string containing the UTF‑8 bytes 0xE2 0x9C 0x93."
          },
          {
            "input": [
              {
                "parameter": "str",
                "value": "\"\\u{1F600}\""
              }
            ],
            "expected": "String.fromCharCode(0xF0,0x9F,0x98,0x80)",
            "description": "Encode an emoji (U+1F600). The UTF‑8 encoding should be the 4‑byte sequence 0xF0 0x9F 0x98 0x80."
          },
          {
            "input": [
              {
                "parameter": "str",
                "value": "123"
              }
            ],
            "expected": "\"123\"",
            "description": "Non‑string input (number) is coerced to a string before encoding; result should be the UTF‑8 binary representation of \"123\"."
          },
          {
            "input": [
              {
                "parameter": "str",
                "value": "\"\\uD800\""
              }
            ],
            "expected": "URIError",
            "description": "Isolated high surrogate (U+D800) is an invalid UTF‑16 sequence; encodeURIComponent throws a URIError which propagates from encodeUtf8."
          },
          {
            "input": [
              {
                "parameter": "str",
                "value": "\"\\uDC00\""
              }
            ],
            "expected": "URIError",
            "description": "Isolated low surrogate (U+DC00) is an invalid UTF‑16 sequence; encodeURIComponent throws a URIError."
          },
          {
            "input": [
              {
                "parameter": "str",
                "value": "\"\\uD800\\uDC00\""
              }
            ],
            "expected": "String.fromCharCode(0xF0,0x90,0x80,0x80)",
            "description": "Valid surrogate pair representing U+10000; should be encoded to UTF‑8 bytes 0xF0 0x90 0x80 0x80."
          }
        ];
    
        cases.forEach(testCase => {
          // Evaluate the input literal (may be a string, number, etc.)
          const rawInput = testCase.input[0].value;
          const input = eval(rawInput); // eslint-disable-line no-eval
    
          const description = testCase.description || 'encodeUtf8 case';
    
          if (testCase.expected === 'URIError') {
            // The function should throw a URIError for malformed UTF‑16.
            assert.throws(
              () => node_forge.util.encodeUtf8(input),
              URIError,
              description
            );
          } else {
            // Expected result is either a quoted string or a call to String.fromCharCode.
            const expected = eval(testCase.expected); // eslint-disable-line no-eval
            const result = node_forge.util.encodeUtf8(input);
            assert.strictEqual(result, expected, description);
            // Verify that decodeUtf8 can round‑trip the result.
            const roundTrip = node_forge.util.decodeUtf8(result);
            // For non‑string inputs (e.g., numbers) forge coerces to string before encoding.
            const originalString = typeof input === 'string' ? input : String(input);
            assert.strictEqual(roundTrip, originalString, `Round‑trip failed for case: ${description}`);
          }
        });
      });
});
