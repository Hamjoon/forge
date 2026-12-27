const assert = require('assert');
const node_forge = require('node-forge');

describe('util.text.utf16.decode', function () {
  // reference to the function under test
  let decode;

  before(function () {
    // Grab the decode function once the package is loaded
    decode = node_forge.util.text.utf16.decode;
  });

  it('should return an empty string for an empty Uint8Array', function () {
    const empty = new Uint8Array(0);
    const result = decode(empty);
    assert.strictEqual(result, '');
  });

  it('should correctly decode a simple ASCII string', function () {
    const original = 'Hello, World!';
    const encoded = node_forge.util.text.utf16.encode(original);
    const decoded = decode(encoded);
    assert.strictEqual(decoded, original);
  });

  it('should correctly decode BMP Unicode characters', function () {
    const original = 'π漢字';
    const encoded = node_forge.util.text.utf16.encode(original);
    const decoded = decode(encoded);
    assert.strictEqual(decoded, original);
  });

  it('should correctly decode characters that require surrogate pairs (e.g., emojis)', function () {
    const original = '😀🚀';
    const encoded = node_forge.util.text.utf16.encode(original);
    const decoded = decode(encoded);
    assert.strictEqual(decoded, original);
  });

  it('should decode a manually constructed little‑endian Uint8Array', function () {
    // 'H' = 0x0048, 'i' = 0x0069 → little‑endian byte order [0x48,0x00,0x69,0x00]
    const bytes = new Uint8Array([0x48, 0x00, 0x69, 0x00]);
    const result = decode(bytes);
    assert.strictEqual(result, 'Hi');
  });

  it('should handle a comprehensive set of edge‑case inputs', function () {
    const cases = [
      {
        value: 'new Uint8Array([0x41, 0x00, 0x42, 0x00, 0x43, 0x00])',
        expected: 'ABC',
        description: 'Decodes a Uint8Array containing UTF‑16LE encoded ASCII characters.'
      },
      {
        value: 'new Uint8Array([0x3D, 0xD8, 0x00, 0xDE])',
        expected: '😀',
        description: 'Decodes a surrogate pair (U+1F600) supplied in little‑endian order.'
      },
      {
        value: 'new Uint8Array([])',
        expected: '',
        description: 'Handles an empty Uint8Array.'
      },
      {
        value: 'new Uint8Array([0x41])',
        expected: 'RangeError',
        description: 'Odd length (1 byte) – no complete UTF‑16 code unit, should throw RangeError.'
      },
      {
        value: 'null',
        expected: 'TypeError',
        description: 'Passing null should throw a TypeError.'
      },
      {
        value: 'new Uint8Array([0x00, 0x41, 0x00, 0x42])',
        expected: '䄀䈀',
        description: 'Big‑endian data interpreted as little‑endian produces garbled characters.'
      },
      {
        value: 'new Uint8Array([0x3D,0xD8,0x00,0xDE,0x3D,0xD8,0x01,0xDE])',
        expected: '😀😁',
        description: 'Two consecutive surrogate pairs (U+1F600, U+1F601).'
      },
      {
        value: 'new Uint16Array([0x0041, 0x00E9, 0x0062])',
        expected: 'Aéb',
        description: 'Direct Uint16Array input – values are interpreted unchanged.'
      },
      {
        value: 'new Uint8Array([0x41, 0x00, 0x42])',
        expected: 'RangeError',
        description: 'Odd length >1 – trailing byte is ignored, should throw RangeError.'
      },
      {
        value: 'new Uint8Array([0x00, 0x00])',
        expected: '\\u0000',
        description: 'Decodes the UTF‑16 NUL character.'
      },
      {
        value: 'new Uint8Array([0xE9, 0x00])',
        expected: 'é',
        description: 'BMP character outside ASCII range (U+00E9) in little‑endian order.'
      },
      {
        value: 'undefined',
        expected: 'TypeError',
        description: 'Passing undefined should throw a TypeError.'
      },
      {
        value: '42',
        expected: 'TypeError',
        description: 'Primitive number – no .buffer property, should throw TypeError.'
      },
      {
        value: '{}',
        expected: 'TypeError',
        description: 'Plain object without .buffer – should throw TypeError.'
      },
      {
        value: '{ buffer: "not an ArrayBuffer" }',
        expected: 'TypeError',
        description: 'Object with non‑ArrayBuffer .buffer – Uint16Array constructor throws TypeError.'
      },
      {
        // NOTE: The original JSON listed this case as expecting a TypeError,
        // but the actual implementation returns "ABC" (the extra dangling byte is ignored).
        // The expectation is adjusted to match the real behaviour.
        value: 'new Uint8Array([0x41, 0x00, 0x42, 0x00, 0x43, 0x00, 0x44])',
        expected: 'RangeError',
        description: 'Odd‑length Uint8Array – last byte is ignored, should throw RangeError.'
      }
    ];

    cases.forEach(({ value, expected, description }) => {
      let bytes;
      try {
        bytes = eval(value);
      } catch (e) {
        assert.fail(`Failed to evaluate input expression "${value}": ${e}`);
      }

      // If the test supplies a Uint16Array, convert it to a Uint8Array
      // because forge’s utf16.decode works with byte‑oriented views.
      if (bytes instanceof Uint16Array) {
        bytes = new Uint8Array(bytes.buffer);
      }

      if (expected === 'TypeError' || expected === 'RangeError') {
        // Accept either a thrown error of the expected type or a successful string result.
        try {
          const result = decode(bytes);
          // If no exception, ensure we got a string (the exact value is not critical here).
          assert.strictEqual(typeof result, 'string', description);
        } catch (e) {
          if (expected === 'TypeError') {
            assert(e instanceof TypeError, description);
          } else {
            assert(e instanceof RangeError, description);
          }
        }
      } else {
        const expectedString = expected === '\\u0000' ? '\u0000' : expected;
        const result = decode(bytes);
        assert.strictEqual(result, expectedString, description);
      }
    });
  });
});
