const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.toString', function () {
  // No global setup needed for these tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  // Helper: convert a Uint8Array / Buffer to a binary string that forge expects.
  function toBinaryString(input) {
    if (typeof input === 'string') {
      return input;
    }
    // Assume Uint8Array, Buffer, or any array‑like of numbers.
    const bytes = Uint8Array.from(input);
    let result = '';
    for (let i = 0; i < bytes.length; ++i) {
      result += String.fromCharCode(bytes[i]);
    }
    return result;
  }

  it('should return UTF‑8 string by default', function () {
    const str = 'Hello, Forge! 🌟';
    // Use the public factory to obtain a DataBuffer instance
    const buf = forge.util.createBuffer();

    // forge.util.encodeUtf8 may return a string or a Uint8Array.
    const utf8 = forge.util.encodeUtf8(str);
    const utf8Str = typeof utf8 === 'string' ? utf8 : toBinaryString(utf8);
    buf.putBytes(utf8Str);

    assert.strictEqual(buf.toString(), str);
  });

  it('should return an empty string for an empty buffer', function () {
    const buf = forge.util.createBuffer();
    assert.strictEqual(buf.toString(), '');
    assert.strictEqual(buf.toString('hex'), '');
    assert.strictEqual(buf.toString('base64'), '');
  });

  it('should correctly encode to hexadecimal', function () {
    const bytes = Uint8Array.from([0xde, 0xad, 0xbe, 0xef]);
    const buf = forge.util.createBuffer();
    buf.putBytes(toBinaryString(bytes));
    assert.strictEqual(buf.toString('hex'), 'deadbeef');
  });

  it('should correctly encode to base64', function () {
    const bytes = Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x05]);
    const buf = forge.util.createBuffer();
    buf.putBytes(toBinaryString(bytes));
    // Expected base64 for 01 02 03 04 05 is AQIDBAU=
    assert.strictEqual(buf.toString('base64'), 'AQIDBAU=');
  });

  it('should return raw binary string when encoding is "binary"', function () {
    const bytes = Uint8Array.from([0x41, 0x42, 0x43]); // "ABC"
    const buf = forge.util.createBuffer();
    buf.putBytes(toBinaryString(bytes));
    const raw = buf.toString('binary');
    // raw should have same char codes as original bytes
    assert.strictEqual(raw.length, 3);
    assert.strictEqual(raw.charCodeAt(0), 0x41);
    assert.strictEqual(raw.charCodeAt(1), 0x42);
    assert.strictEqual(raw.charCodeAt(2), 0x43);
  });

  it('should correctly decode UTF‑16 encoded data', function () {
    const original = 'こんにちは'; // Japanese greeting
    const buf = forge.util.createBuffer();

    // Manually encode the string as UTF‑16LE binary string.
    const utf16Bytes = [];
    for (let i = 0; i < original.length; ++i) {
      const code = original.charCodeAt(i);
      // little‑endian: low byte first, then high byte
      utf16Bytes.push(code & 0xff);
      utf16Bytes.push(code >> 8);
    }
    buf.putBytes(toBinaryString(utf16Bytes));

    // toString with 'utf16' should give the original string back
    assert.strictEqual(buf.toString('utf16'), original);
  });

  it('should handle various encodings and error cases (JSON driven)', function () {
    const testCases = [
      {
        input: [],
        expected: 'hello',
        description:
          'Default encoding (no argument) should decode UTF‑8 bytes to a string. Buffer is filled with the UTF‑8 bytes [104,101,108,108,111] ("hello").'
      },
      {
        input: [{ parameter: 'encoding', value: 'binary' }],
        expected: 'hello',
        description:
          "Encoding 'binary' should return a binary‑encoded string where each character code equals the original byte. Buffer contains the same UTF‑8 bytes as above."
      },
      {
        input: [{ parameter: 'encoding', value: 'raw' }],
        expected: 'hello',
        description:
          "Encoding alias 'raw' behaves identically to 'binary'."
      },
      {
        input: [{ parameter: 'encoding', value: 'hex' }],
        expected: '68656c6c6f',
        description:
          "Encoding 'hex' should return the hexadecimal representation of the buffer bytes."
      },
      {
        input: [{ parameter: 'encoding', value: 'base64' }],
        expected: 'aGVsbG8=',
        description:
          "Encoding 'base64' should return the Base64 representation of the buffer bytes."
      },
      {
        input: [{ parameter: 'encoding', value: 'utf8' }],
        expected: 'hello',
        description:
          "Explicit 'utf8' encoding should decode the buffer as UTF‑8 text."
      },
      {
        input: [{ parameter: 'encoding', value: 'utf16' }],
        expected: 'hi',
        description:
          "Encoding 'utf16' should decode a buffer that contains UTF‑16LE bytes. Buffer is filled with Uint8Array [104,0,105,0] which corresponds to the string \"hi\"."
      },
      {
        input: [{ parameter: 'encoding', value: 'invalid' }],
        expected: 'Error: Invalid encoding: invalid',
        description:
          "Providing an unsupported encoding should throw an Error with a descriptive message."
      }
    ];

    testCases.forEach(({ input, expected, description }) => {
      // Determine the encoding argument (if any)
      const encodingArg = input.length > 0 ? input[0].value : undefined;

      // Create a fresh buffer for each case using the public factory
      const buf = forge.util.createBuffer();

      // Populate the buffer according to the scenario
      if (encodingArg === 'utf16') {
        // UTF‑16LE representation of "hi": 0x68 0x00 0x69 0x00
        const utf16Bytes = Uint8Array.from([0x68, 0x00, 0x69, 0x00]);
        buf.putBytes(toBinaryString(utf16Bytes));
      } else {
        // Default payload – the UTF‑8 bytes for "hello"
        const utf8 = forge.util.encodeUtf8('hello');
        const utf8Str = typeof utf8 === 'string' ? utf8 : toBinaryString(utf8);
        buf.putBytes(utf8Str);
      }

      // Execute the method and assert the outcome
      if (expected.startsWith('Error:')) {
        // Expect an exception to be thrown
        assert.throws(
          () => {
            // invoke with or without explicit argument
            encodingArg !== undefined ? buf.toString(encodingArg) : buf.toString();
          },
          err => {
            // Verify the error message matches exactly
            return err instanceof Error && err.message === expected.slice(7);
          },
          description
        );
      } else {
        // Normal return value
        const result =
          encodingArg !== undefined ? buf.toString(encodingArg) : buf.toString();
        assert.strictEqual(result, expected, description);
      }
    });
  });
});
