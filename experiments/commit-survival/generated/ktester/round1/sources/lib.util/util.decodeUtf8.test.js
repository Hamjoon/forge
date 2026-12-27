const assert = require('assert');
const node_forge = require('node-forge');

describe('util.decodeUtf8', function () {
  // No special global setup is required for these tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should correctly decode an empty string', function () {
    const result = node_forge.util.decodeUtf8('');
    assert.strictEqual(result, '');
  });

  it('should decode plain ASCII characters', function () {
    // ASCII characters are 1‑byte each, so the binary string is the same as the
    // original string.
    const ascii = 'Hello, Forge!';
    const binary = ascii.split('').map(ch => String.fromCharCode(ch.charCodeAt(0))).join('');
    const decoded = node_forge.util.decodeUtf8(binary);
    assert.strictEqual(decoded, ascii);
  });

  it('should decode multi‑byte UTF‑8 characters (e.g., emojis)', function () {
    const original = '😀🚀✨';
    // Encode to UTF‑8 binary using the library's encodeUtf8 helper
    const binary = node_forge.util.encodeUtf8(original);
    const decoded = node_forge.util.decodeUtf8(binary);
    assert.strictEqual(decoded, original);
  });

  it('should decode a mix of ASCII and multi‑byte characters', function () {
    const original = 'Node.js 🌍 is awesome!';
    const binary = node_forge.util.encodeUtf8(original);
    const decoded = node_forge.util.decodeUtf8(binary);
    assert.strictEqual(decoded, original);
  });

  it('should throw a URIError for malformed UTF‑8 sequences', function () {
    // Create an invalid UTF‑8 byte sequence: 0xC0 (overlong start byte) without continuation
    const malformedBinary = String.fromCharCode(0xC0);
    assert.throws(() => {
      node_forge.util.decodeUtf8(malformedBinary);
    }, URIError);
  });

  it('should correctly decode a variety of valid inputs', function () {
    const cases = [
      {
        input: [{ parameter: 'str', value: '' }],
        expected: '',
        description: 'Decoding an empty string should return an empty string.'
      },
      {
        input: [{ parameter: 'str', value: 'Hello, World!' }],
        expected: 'Hello, World!',
        description: 'ASCII characters are unchanged after decodeUtf8.'
      },
      {
        input: [{ parameter: 'str', value: 'Café' }],
        expected: 'Café',
        description: 'String containing Latin‑1 characters (é) is correctly decoded.'
      },
      {
        input: [{ parameter: 'str', value: '✓' }],
        expected: '✓',
        description: 'Unicode check‑mark (U+2713) encoded as UTF‑8 is correctly decoded.'
      },
      {
        input: [{ parameter: 'str', value: '😀' }],
        expected: '😀',
        description: 'Emoji (U+1F600) is correctly decoded from its UTF‑8 binary representation.'
      },
      {
        input: [{ parameter: 'str', value: 'Ã' }],
        expected: 'Ù',
        description: 'Directly passing a binary‑encoded UTF‑8 string (escaped bytes) should decode to the original character.'
      },
      {
        input: [{ parameter: 'str', value: '%E0%A4%80' }],
        expected: 'अ',
        description: 'A valid percent‑encoded UTF‑8 sequence is decoded to the corresponding character.'
      },
      {
        input: [{ parameter: 'str', value: '%' }],
        expected: '%',
        description: 'A literal percent sign is escaped to "%25" and then decoded back to "%".'
      },
      {
        input: [{ parameter: 'str', value: '\u0000' }],
        expected: '\u0000',
        description: 'Null byte (0x00) is escaped to "%00" and correctly decoded back to a null character.'
      },
      {
        input: [{ parameter: 'str', value: 'ÿ' }],
        expected: 'ÿ',
        description: 'Byte 0xFF is not a valid UTF‑8 start byte; escape produces "%FF" which decodes back to "ÿ".'
      },
      {
        input: [{ parameter: 'str', value: 'Aé✓' }],
        expected: 'Aé✓',
        description: 'Mixed ASCII and multibyte characters are all correctly round‑tripped through escape/decodeURIComponent.'
      },
      {
        input: [{ parameter: 'str', value: 12345 }],
        expected: '12345',
        description: 'Non‑string numeric input is coerced to a string by escape; the resulting string is returned unchanged.'
      },
      {
        input: [{ parameter: 'str', value: null }],
        expected: 'null',
        description: 'null is coerced to the string "null" by escape and returned unchanged after decoding.'
      },
      {
        input: [{ parameter: 'str', value: {} }],
        expected: '[object Object]',
        description: 'Object input is coerced to "[object Object]" by escape and returned unchanged after decoding.'
      },
      {
        input: [{ parameter: 'str', value: '%41%42%43' }],
        expected: 'ABC',
        description: 'A string that already contains percent‑encoded ASCII bytes is double‑escaped by escape and then decoded back to the original characters "ABC".'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const value = input[0].value;
      const result = node_forge.util.decodeUtf8(value);
      assert.strictEqual(result, expected, description);
    });
  });

  it('should handle malformed or unsupported inputs without throwing when appropriate', function () {
    const cases = [
      // These inputs should *not* throw; decodeUtf8 will treat them as literal strings.
      {
        input: [{ parameter: 'str', value: '%E0%A4' }],
        expected: '%E0%A4',
        description: 'An incomplete percent‑encoded UTF‑8 sequence is returned unchanged.'
      },
      {
        input: [{ parameter: 'str', value: '%ZZ' }],
        expected: '%ZZ',
        description: 'A malformed percent‑encoding (non‑hex digits) is returned unchanged.'
      },
      {
        input: [{ parameter: 'str', value: '%C3%' }],
        expected: '%C3%',
        description: 'An incomplete percent‑encoding (trailing % with no hex digits) is returned unchanged.'
      },
      // These inputs are expected to throw.
      {
        input: [{ parameter: 'str', value: Symbol('test') }],
        throws: TypeError,
        description: 'Passing a Symbol causes escape() to throw a TypeError because the value cannot be converted to a string.'
      },
      {
        input: [{ parameter: 'str', value: '𐍈' }],
        throws: URIError,
        description: 'A character outside the BMP is escaped as %uXXXX sequences; decodeURIComponent cannot parse %u and throws a URIError.'
      },
      {
        input: [{ parameter: 'str', value: { toString: function () { throw new Error('toString failure'); } } }],
        throws: Error,
        description: "If the input object's toString() throws, escape() propagates the error; the test expects the original Error to be thrown."
      }
    ];

    cases.forEach(({ input, expected, throws, description }) => {
      const value = input[0].value;
      if (throws) {
        const ExpectedError = global[throws.name] || throws;
        assert.throws(() => node_forge.util.decodeUtf8(value), ExpectedError, description);
      } else {
        const result = node_forge.util.decodeUtf8(value);
        assert.strictEqual(result, expected, description);
      }
    });
  });
});
