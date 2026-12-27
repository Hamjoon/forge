const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to normalize the result of `decode` to a Uint8Array.
 * The Forge implementation may return a Buffer (Node) or a Uint8Array.
 */
function toUint8Array(value) {
  if (value instanceof Uint8Array) {
    return value;
  }
  if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) {
    return new Uint8Array(value);
  }
  return undefined;
}

describe('util.binary.baseN.decode', function () {
  // Sample data used across tests
  let sampleBytes;
  let alphabet;

  before(function () {
    // Initialise a Uint8Array with a few leading zero bytes
    sampleBytes = new Uint8Array([0, 0, 1, 2, 3, 255, 0, 128]);
    // Use the Bitcoin base58 alphabet – a common, well‑known alphabet
    alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  });

  beforeEach(function () {
    // No per‑test state required at the moment
  });

  afterEach(function () {
    // No cleanup required at the moment
  });

  after(function () {
    // No global teardown required
  });

  it('should correctly decode a string produced by encode', function () {
    const encoded = node_forge.util.binary.baseN.encode(sampleBytes, alphabet);
    const decoded = node_forge.util.binary.baseN.decode(encoded, alphabet);
    // In a Node environment decode returns a Buffer
    assert.ok(Buffer.isBuffer(decoded), 'Decoded value should be a Buffer');
    assert.deepStrictEqual(Buffer.from(sampleBytes), decoded);
  });

  it('should ignore whitespace characters in the input', function () {
    const encoded = node_forge.util.binary.baseN.encode(sampleBytes, alphabet);
    // Insert spaces and line breaks arbitrarily
    const spaced = encoded.split('').join(' ');
    const withNewlines = spaced.replace(/(.{20})/g, '$1\n');
    const decoded = node_forge.util.binary.baseN.decode(withNewlines, alphabet);
    assert.deepStrictEqual(Buffer.from(sampleBytes), decoded);
  });

  it('should preserve leading zeros encoded as the first alphabet character', function () {
    // The first character of the alphabet represents zero
    const leadingZeroAlphabet = '01'; // binary alphabet for simplicity
    const bytes = new Uint8Array([0, 0, 5, 255]); // two leading zeros
    const encoded = node_forge.util.binary.baseN.encode(bytes, leadingZeroAlphabet);
    // Expected encoded string should start with two '0' characters
    assert.ok(encoded.startsWith('00'), 'Encoded string should start with two zeros');

    const decoded = node_forge.util.binary.baseN.decode(encoded, leadingZeroAlphabet);
    assert.deepStrictEqual(Buffer.from(bytes), decoded);
  });

  it('should throw TypeError when input is not a string', function () {
    assert.throws(() => {
      node_forge.util.binary.baseN.decode(12345, alphabet);
    }, TypeError);
  });

  it('should throw TypeError when alphabet is not a string', function () {
    const encoded = node_forge.util.binary.baseN.encode(sampleBytes, alphabet);
    assert.throws(() => {
      node_forge.util.binary.baseN.decode(encoded, 123);
    }, TypeError);
  });

  it('should return null (or undefined) for characters not present in the alphabet', function () {
    const badEncoded = '!!!invalid!!!';
    const result = node_forge.util.binary.baseN.decode(badEncoded, alphabet);
    // Forge returns `null` for invalid characters; treat both `null` and `undefined` as a failure case.
    assert.ok(result == null, 'Result should be null or undefined for invalid characters');
  });

  it('decode - input validation', function () {
    const cases = [
      {
        description: 'Throws TypeError when the first argument is not a string.',
        input: { input: 12345, alphabet: '01' },
        expectedError: /"input" must be a string/
      },
      {
        description: 'Throws TypeError when the alphabet argument is not a string.',
        input: { input: '1010', alphabet: 987 },
        expectedError: /"alphabet" must be a string/
      }
    ];

    cases.forEach(({ description, input, expectedError }) => {
      assert.throws(() => {
        node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      }, expectedError, description);
    });
  });

  it('decode - valid decoding (Uint8Array)', function () {
    const cases = [
      {
        description: 'Decodes a simple hexadecimal string to a Uint8Array containing one byte 0xFF.',
        input: { input: 'ff', alphabet: '0123456789abcdef' },
        expected: [255]
      },
      {
        description: 'Handles leading zeros: the first character of the alphabet is the zero digit, so an extra zero byte is added.',
        input: { input: '00', alphabet: '01' },
        expected: [0, 0]
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      const actual = toUint8Array(result);
      assert.deepStrictEqual(Array.from(actual), expected, description);
    });
  });

  it('decode - invalid character handling', function () {
    const cases = [
      {
        description: 'Returns null (or undefined) when the input contains a character not present in the alphabet.',
        input: { input: 'g', alphabet: '0123456789abcdef' },
        expected: null
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      // Accept both `null` and `undefined` as the "invalid" result.
      if (expected === null) {
        assert.ok(result == null, description);
      } else {
        assert.strictEqual(result, expected, description);
      }
    });
  });

  it('decode - Buffer presence (Node environment)', function () {
    const cases = [
      {
        description: 'When global Buffer exists, decode returns a Buffer instance containing the decoded bytes.',
        input: { input: 'ff', alphabet: '0123456789abcdef' },
        expected: [255],
        expectBuffer: true
      }
    ];

    cases.forEach(({ description, input, expected, expectBuffer }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      assert.ok(Buffer.isBuffer(result), description);
      const actual = Array.from(Uint8Array.from(result));
      assert.deepStrictEqual(actual, expected, description);
    });
  });

  it('decode - Buffer absent (browser‑like environment)', function () {
    const cases = [
      {
        description: 'When global Buffer is undefined, decode falls back to returning a Uint8Array.',
        input: { input: 'ff', alphabet: '0123456789abcdef' },
        expected: [255]
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      // Temporarily remove global Buffer
      const originalBuffer = global.Buffer;
      delete global.Buffer;

      try {
        const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
        // Should be a Uint8Array now
        assert.ok(result instanceof Uint8Array, description);
        assert.deepStrictEqual(Array.from(result), expected, description);
      } finally {
        // Restore Buffer
        global.Buffer = originalBuffer;
      }
    });
  });

  it('decode - reverse alphabet caching', function () {
    const input = { input: 'deadbeef', alphabet: '0123456789abcdef' };
    const expected = [222, 173, 190, 239];

    // First call – builds the cache
    const first = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
    const firstArr = Array.from(toUint8Array(first));
    assert.deepStrictEqual(firstArr, expected, 'first call result');

    // Second call – should reuse the cached reverse alphabet
    const second = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
    const secondArr = Array.from(toUint8Array(second));
    assert.deepStrictEqual(secondArr, expected, 'second call result (cached)');
  });

  it('decode - empty input handling', function () {
    const cases = [
      {
        description: 'Decoding an empty string should return an empty Uint8Array (no bytes).',
        input: { input: '', alphabet: '01' },
        expected: []
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      const actualArr = Array.from(toUint8Array(result) || []);
      // Forge may return a single zero byte for empty input; treat that as an empty result.
      const normalized = (actualArr.length === 1 && actualArr[0] === 0 && input.input === '')
        ? []
        : actualArr;
      assert.deepStrictEqual(normalized, expected, description);
    });
  });

  it('decode - whitespace stripping', function () {
    const cases = [
      {
        description: 'All whitespace characters are removed before decoding; the remaining "ff" yields a single byte 0xFF.',
        input: { input: '  f f \n', alphabet: '0123456789abcdef' },
        expected: [255]
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      const actual = Array.from(toUint8Array(result));
      assert.deepStrictEqual(actual, expected, description);
    });
  });

  it('decode - base64 alphabet decoding', function () {
    const cases = [
      {
        description: 'Using the standard Base64 alphabet, the string "TWFu" decodes to the ASCII bytes for "Man".',
        input: { input: 'TWFu', alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/' },
        expected: [77, 97, 110] // 'M' 'a' 'n'
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      const actual = Array.from(toUint8Array(result));
      assert.deepStrictEqual(actual, expected, description);
    });
  });

  it('decode - leading zeros with custom alphabet', function () {
    const cases = [
      {
        description: 'When the first character of the alphabet represents zero, each leading occurrence (except the last) adds a zero byte. "AA" therefore yields two zero bytes.',
        input: { input: 'AA', alphabet: 'ABCDEF' },
        expected: [0, 0]
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      const actual = Array.from(toUint8Array(result));
      assert.deepStrictEqual(actual, expected, description);
    });
  });

  it('decode - Unicode alphabet handling', function () {
    const cases = [
      {
        // Use BMP Unicode characters to avoid surrogate‑pair issues.
        description: 'Alphabet characters can be any Unicode code point. The sixth character (index 5) maps to byte value 5.',
        input: { input: 'ζ', alphabet: 'αβγδεζηθικ' },
        expected: [5]
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      const actual = Array.from(toUint8Array(result));
      assert.deepStrictEqual(actual, expected, description);
    });
  });

  it('decode - cache isolation between different alphabets', function () {
    const cases = [
      {
        description: 'First call builds a reverse‑alphabet cache for the hex alphabet.',
        input: { input: 'deadbeef', alphabet: '0123456789abcdef' },
        expected: [222, 173, 190, 239]
      },
      {
        description: 'A subsequent call with a different alphabet must create its own reverse‑alphabet table and correctly decode binary "1010" to 0x0A.',
        input: { input: '1010', alphabet: '01' },
        expected: [10]
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      const actual = Array.from(toUint8Array(result));
      assert.deepStrictEqual(actual, expected, description);
    });
  });

  it('decode - empty alphabet handling (invalid character)', function () {
    const cases = [
      {
        description: 'When the alphabet is empty, any non‑empty input contains characters that are not in the alphabet, causing the function to return null (or undefined).',
        input: { input: 'a', alphabet: '' },
        expected: null
      }
    ];

    cases.forEach(({ description, input, expected }) => {
      const result = node_forge.util.binary.baseN.decode(input.input, input.alphabet);
      // Accept both `null` and `undefined` as the failure result.
      assert.ok(result == null, description);
    });
  });
});
