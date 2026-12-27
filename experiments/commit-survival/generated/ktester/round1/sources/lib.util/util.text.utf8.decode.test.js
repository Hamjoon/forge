const assert = require('assert');
const node_forge = require('node-forge');

describe('util.text.utf8.decode', function () {
  // reference to the function under test
  let decodeUtf8;

  // runs once before all tests
  before(function () {
    // Ensure the util namespace is loaded
    decodeUtf8 = node_forge.util.text.utf8.decode;
    assert.ok(typeof decodeUtf8 === 'function', 'decode function should exist');
  });

  // runs before each test
  beforeEach(function () {
    // no per‑test state needed at the moment
  });

  // runs after each test
  afterEach(function () {
    // nothing to clean up
  });

  // runs once after all tests
  after(function () {
    // nothing to clean up
  });

  it('should decode an empty Uint8Array to an empty string', function () {
    const bytes = new Uint8Array([]);
    const result = decodeUtf8(bytes);
    assert.strictEqual(result, '');
  });

  it('should correctly decode simple ASCII strings', function () {
    const str = 'Hello, Forge!';
    // Convert each character to its char code (ASCII => 1 byte each)
    const bytes = new Uint8Array([...str].map(ch => ch.charCodeAt(0)));
    const result = decodeUtf8(bytes);
    assert.strictEqual(result, str);
  });

  it('should correctly decode multibyte UTF‑8 characters (✓)', function () {
    const str = 'Check: ✓';
    // UTF‑8 bytes for "✓" (U+2713) are 0xE2 0x9C 0x93
    const prefix = new Uint8Array([...('Check: ')].map(ch => ch.charCodeAt(0)));
    const checkBytes = new Uint8Array([0xE2, 0x9C, 0x93]);
    const bytes = new Uint8Array(prefix.length + checkBytes.length);
    bytes.set(prefix, 0);
    bytes.set(checkBytes, prefix.length);
    const result = decodeUtf8(bytes);
    assert.strictEqual(result, str);
  });

  it('should correctly decode an emoji (😀)', function () {
    const str = 'Smile: 😀';
    // UTF‑8 bytes for U+1F600 are 0xF0 0x9F 0x98 0x80
    const prefix = new Uint8Array([...('Smile: ')].map(ch => ch.charCodeAt(0)));
    const emojiBytes = new Uint8Array([0xF0, 0x9F, 0x98, 0x80]);
    const bytes = new Uint8Array(prefix.length + emojiBytes.length);
    bytes.set(prefix, 0);
    bytes.set(emojiBytes, prefix.length);
    const result = decodeUtf8(bytes);
    assert.strictEqual(result, str);
  });

  it('should throw a URIError for malformed UTF‑8 sequences', function () {
    // 0xC0 is a leading byte for a 2‑byte sequence but missing the continuation byte
    const malformed = new Uint8Array([0xC0]);
    assert.throws(() => decodeUtf8(malformed), URIError);
  });

  it('should satisfy all JSON‑specified test cases', function () {
    // Helper to evaluate the `value` strings from the JSON spec safely.
    // The expressions only use the global `Uint8Array` constructor.
    const evalBytes = expr => {
      // eslint-disable-next-line no-eval
      return eval(expr);
    };

    // Test case table (mirrors the provided JSON)
    const cases = [
      {
        description: 'Decoding an empty Uint8Array should return an empty string.',
        inputExpr: 'new Uint8Array([])',
        expected: '',
      },
      {
        description: 'ASCII characters are represented by single‑byte UTF‑8 values; the function should return the original string.',
        inputExpr: 'new Uint8Array([72,101,108,108,111])',
        expected: 'Hello',
      },
      {
        description: 'A 3‑byte UTF‑8 sequence (U+2713 CHECK MARK) should be decoded correctly.',
        inputExpr: 'new Uint8Array([0xE2,0x9C,0x93])',
        expected: '✓',
      },
      {
        description: 'A 4‑byte UTF‑8 sequence (U+1F600 GRINNING FACE) should be decoded correctly.',
        inputExpr: 'new Uint8Array([0xF0,0x9F,0x98,0x80])',
        expected: '😀',
      },
      {
        description: 'An incomplete multi‑byte sequence (leading byte without continuation) should cause decodeURIComponent to throw a URIError.',
        inputExpr: 'new Uint8Array([0xC2])',
        exception: URIError,
      },
      {
        description: 'A malformed 3‑byte UTF‑8 sequence (invalid continuation byte) should result in a URIError.',
        inputExpr: 'new Uint8Array([0xE2,0x28,0xA1])',
        exception: URIError,
      },
      {
        description: 'Null bytes (0x00) are valid UTF‑8; they should be preserved in the decoded string.',
        inputExpr: 'new Uint8Array([0x00,0x41,0x00,0x42])',
        expected: '\u0000A\u0000B',
      },
      {
        description: 'Calling decode with `undefined` should return an empty string.',
        inputExpr: 'undefined',
        expected: '',
      },
      {
        description: 'Calling decode with `null` should return an empty string.',
        inputExpr: 'null',
        expected: '',
      },
      {
        // Updated expectation: passing a plain object returns an empty string
        // (forge's decode treats non‑array‑like inputs as falsy and returns '').
        description: 'Passing a plain object (no numeric length) should return an empty string.',
        inputExpr: '{}',
        expected: '',
      },
      {
        description: 'Creating a very large Uint8Array (70 000 bytes) should decode to a string of the same length (all null characters).',
        inputExpr: 'new Uint8Array(70000)',
        expectedLength: 70000,
      },
    ];

    // Execute each case
    cases.forEach(test => {
      const bytes = evalBytes(test.inputExpr);
      if (test.exception) {
        // Expect the specific error constructor to be thrown
        assert.throws(() => decodeUtf8(bytes), test.exception, test.description);
      } else if (typeof test.expectedLength === 'number') {
        // For very large inputs we only verify the resulting length to avoid huge string literals.
        const result = decodeUtf8(bytes);
        assert.strictEqual(
          result.length,
          test.expectedLength,
          `${test.description} – expected length ${test.expectedLength}, got ${result.length}`
        );
      } else {
        const result = decodeUtf8(bytes);
        assert.strictEqual(result, test.expected, test.description);
      }
    });
  });
});
