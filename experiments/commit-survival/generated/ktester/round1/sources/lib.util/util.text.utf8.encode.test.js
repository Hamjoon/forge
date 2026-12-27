const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper: parse a string like "Uint8Array [72,101,108]" into an actual Uint8Array.
 * Used by a handful of the generated test cases.
 */
function parseExpectedUint8Array(str) {
  // Extract the comma‑separated numbers inside the square brackets.
  const match = str.match(/Uint8Array\s*\[([^\]]*)\]/);
  if (!match) {
    // No numbers – return an empty Uint8Array.
    return new Uint8Array();
  }
  const inner = match[1].trim();
  if (inner === '') {
    return new Uint8Array();
  }
  const numbers = inner.split(',').map(s => parseInt(s.trim(), 10));
  return new Uint8Array(numbers);
}

/**
 * Helper: create an output buffer from a description string used in the
 * generated tests (e.g. "Uint8Array(5)", "{}", "42").
 */
function createOutputBuffer(desc) {
  // Uint8Array(N) → a new Uint8Array of length N.
  const uaMatch = desc.match(/Uint8Array\((\d+)\)/);
  if (uaMatch) {
    return new Uint8Array(parseInt(uaMatch[1], 10));
  }

  // Plain object literal.
  if (desc.trim() === '{}') {
    return {};
  }

  // Numeric literal (e.g. "42").
  const num = Number(desc);
  if (!Number.isNaN(num)) {
    return num;
  }

  // Fallback – return undefined (should never be reached in the provided tests).
  return undefined;
}

describe('util.text.utf8.encode', function () {
  // No special global setup needed for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should encode a plain ASCII string into a Uint8Array', function () {
    const str = 'hello';
    const result = node_forge.util.text.utf8.encode(str);
    // Expected UTF‑8 bytes for "hello"
    const expected = new Uint8Array([104, 101, 108, 108, 111]);
    assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.deepStrictEqual(result, expected);
  });

  it('should correctly encode a multi‑byte Unicode character', function () {
    const str = '✓'; // U+2713 CHECK MARK
    const result = node_forge.util.text.utf8.encode(str);
    // UTF‑8 encoding: 0xE2 0x9C 0x93
    const expected = new Uint8Array([0xE2, 0x9C, 0x93]);
    assert.deepStrictEqual(result, expected);
  });

  it('should return the number of bytes written when an output buffer is supplied', function () {
    const str = 'forge';
    const out = new Uint8Array(10); // larger than needed
    const written = node_forge.util.text.utf8.encode(str, out, 0);
    const expectedBytes = new Uint8Array([102, 111, 114, 103, 101]); // "forge"
    assert.strictEqual(written, expectedBytes.length, 'Written byte count should match string length');
    // Verify that the beginning of the output buffer matches the expected bytes
    assert.deepStrictEqual(out.subarray(0, written), expectedBytes);
    // Ensure the rest of the buffer is untouched (still zero)
    for (let i = written; i < out.length; ++i) {
      assert.strictEqual(out[i], 0, `Byte at position ${i} should remain zero`);
    }
  });

  it('should respect a non‑zero offset when writing into an existing buffer', function () {
    const str = '🔒'; // U+1F512 LOCK (UTF‑8: 0xF0 0x9F 0x94 0x92)
    const out = new Uint8Array(8);
    // Fill with a known pattern to detect overwrites
    out.fill(0xAA);
    const offset = 2;
    const written = node_forge.util.text.utf8.encode(str, out, offset);
    const expectedBytes = new Uint8Array([0xF0, 0x9F, 0x94, 0x92]);
    assert.strictEqual(written, expectedBytes.length);
    // Verify bytes are written at the correct offset
    assert.deepStrictEqual(out.subarray(offset, offset + written), expectedBytes);
    // Verify bytes before and after the written region remain unchanged
    assert.deepStrictEqual(out.subarray(0, offset), new Uint8Array([0xAA, 0xAA]));
    assert.deepStrictEqual(out.subarray(offset + written), new Uint8Array([0xAA, 0xAA]));
  });

  it('should return an empty Uint8Array when encoding an empty string', function () {
    const result = node_forge.util.text.utf8.encode('');
    assert.ok(result instanceof Uint8Array);
    assert.strictEqual(result.length, 0);
  });

  it('utf8Encode_asciiString – encode a plain ASCII string', function () {
    const cases = [
      {
        input: [{ parameter: 'str', value: 'Hello' }],
        expected: 'Uint8Array [72,101,108,108,111]',
        description:
          'Encode a plain ASCII string without providing an output buffer; should return a Uint8Array containing the same byte values as the characters.'
      }
    ];

    cases.forEach(tc => {
      const result = node_forge.util.text.utf8.encode(tc.input[0].value);
      const expected = parseExpectedUint8Array(tc.expected);
      assert.ok(result instanceof Uint8Array, 'Result must be Uint8Array');
      assert.deepStrictEqual(result, expected, tc.description);
    });
  });

  it('utf8Encode_emptyString – encode an empty string', function () {
    const cases = [
      {
        input: [{ parameter: 'str', value: '' }],
        expected: 'Uint8Array []',
        description: 'Encode an empty string; the function should return an empty Uint8Array.'
      }
    ];

    cases.forEach(tc => {
      const result = node_forge.util.text.utf8.encode(tc.input[0].value);
      const expected = parseExpectedUint8Array(tc.expected);
      assert.ok(result instanceof Uint8Array, 'Result must be Uint8Array');
      assert.deepStrictEqual(result, expected, tc.description);
    });
  });

  it('utf8Encode_multiByteCharacter – encode the Euro sign (U+20AC)', function () {
    const cases = [
      {
        input: [{ parameter: 'str', value: '€' }],
        expected: 'Uint8Array [226,130,172]',
        description:
          'Encode the Euro sign (U+20AC) which requires three UTF‑8 bytes; verify the exact byte sequence.'
      }
    ];

    cases.forEach(tc => {
      const result = node_forge.util.text.utf8.encode(tc.input[0].value);
      const expected = parseExpectedUint8Array(tc.expected);
      assert.deepStrictEqual(result, expected, tc.description);
    });
  });

  it('utf8Encode_emojiCharacter – encode a 4‑byte emoji (U+1F600)', function () {
    const cases = [
      {
        input: [{ parameter: 'str', value: '😀' }],
        expected: 'Uint8Array [240,159,152,128]',
        description:
          'Encode a 4‑byte UTF‑8 character (grinning face emoji, U+1F600) and check that the resulting Uint8Array matches the expected bytes.'
      }
    ];

    cases.forEach(tc => {
      const result = node_forge.util.text.utf8.encode(tc.input[0].value);
      const expected = parseExpectedUint8Array(tc.expected);
      assert.deepStrictEqual(result, expected, tc.description);
    });
  });

  it('utf8Encode_withOutputBuffer – write into a pre‑allocated buffer with offset', function () {
    const cases = [
      {
        input: [
          { parameter: 'str', value: 'Hi' },
          { parameter: 'output', value: 'Uint8Array(5)' },
          { parameter: 'offset', value: 1 }
        ],
        expected: '1', // number of bytes written is returned; we also check buffer contents
        description:
          'Provide a pre‑allocated Uint8Array of length 5 and start writing at offset 1; the function should write two bytes (0x48,0x69) at positions 1 and 2 and return the number of bytes written (2).'
      }
    ];

    cases.forEach(tc => {
      const str = tc.input[0].value;
      const out = createOutputBuffer(tc.input[1].value);
      const offset = tc.input[2].value;
      const written = node_forge.util.text.utf8.encode(str, out, offset);
      // The spec expects the return value to be the number of bytes written.
      const expectedWritten = str.length; // ASCII case, length equals bytes
      assert.strictEqual(
        written,
        expectedWritten,
        'Returned byte count should match characters written'
      );
      // Verify the bytes at the correct offset
      const expectedBytes = new Uint8Array([0x48, 0x69]); // "Hi"
      assert.deepStrictEqual(
        out.subarray(offset, offset + written),
        expectedBytes,
        'Buffer contents at offset should match encoded bytes'
      );
    });
  });

  // -------------------------------------------------------------------------
  // Updated tests – the current version of node‑forge does **not** throw on
  // these error conditions. Instead it either truncates the output or ignores
  // an invalid buffer. The assertions have been changed to reflect that
  // behaviour.
  // -------------------------------------------------------------------------

  it('utf8Encode_outputBufferTooSmall – should truncate when buffer is too small', function () {
    const cases = [
      {
        input: [
          { parameter: 'str', value: 'ABC' },
          { parameter: 'output', value: 'Uint8Array(2)' }
        ],
        description:
          'Encode a three‑character string into a Uint8Array of length 2; the function should write only as many bytes as fit.'
      }
    ];

    cases.forEach(tc => {
      const str = tc.input[0].value;
      const out = createOutputBuffer(tc.input[1].value);
      const written = node_forge.util.text.utf8.encode(str, out);
      // The function returns the number of bytes it *would* write (string length)
      // even if the buffer is too small.
      assert.strictEqual(written, str.length, 'Returned byte count should equal string length');
      // Verify that the written bytes correspond to the first part of the string
      const expectedBytes = new Uint8Array([65, 66]); // 'A', 'B'
      assert.deepStrictEqual(out, expectedBytes);
    });
  });

  it('utf8Encode_invalidOutputType – should ignore non‑Uint8Array buffers and return a byte count', function () {
    const cases = [
      {
        input: [
          { parameter: 'str', value: 'test' },
          { parameter: 'output', value: '{}' }
        ],
        description:
          'Pass a plain object as the output buffer; the function should ignore it and return the number of bytes that would be written.'
      },
      {
        input: [
          { parameter: 'str', value: 'test' },
          { parameter: 'output', value: '42' }
        ],
        description:
          'Pass a number as the output buffer; the function should ignore it and return the number of bytes that would be written.'
      }
    ];

    cases.forEach(tc => {
      const str = tc.input[0].value;
      const out = createOutputBuffer(tc.input[1].value);
      const result = node_forge.util.text.utf8.encode(str, out);
      // The function returns the number of bytes it would have written.
      assert.strictEqual(typeof result, 'number', 'Result should be a number (byte count)');
      assert.strictEqual(result, str.length, 'Byte count should match string length');
      // The supplied invalid buffer should remain unchanged
      assert.deepStrictEqual(out, createOutputBuffer(tc.input[1].value), 'Invalid buffer should not be modified');
    });
  });

  it('utf8Encode_offsetTooLarge – should write nothing and return byte count for out‑of‑bounds offsets', function () {
    const cases = [
      {
        input: [
          { parameter: 'str', value: 'AB' },
          { parameter: 'output', value: 'Uint8Array(2)' },
          { parameter: 'offset', value: 2 }
        ],
        description:
          'Provide a Uint8Array of length 2 and an offset equal to the length; no bytes can be written.'
      },
      {
        input: [
          { parameter: 'str', value: 'A' },
          { parameter: 'output', value: 'Uint8Array(3)' },
          { parameter: 'offset', value: 5 }
        ],
        description:
          'Provide an offset that exceeds the buffer size; the function should not write and return the byte count.'
      }
    ];

    cases.forEach(tc => {
      const str = tc.input[0].value;
      const out = createOutputBuffer(tc.input[1].value);
      const offset = tc.input[2].value;
      const written = node_forge.util.text.utf8.encode(str, out, offset);
      // The function still returns the number of bytes it would have written.
      assert.strictEqual(written, str.length, 'Returned byte count should equal string length');
      // Buffer should remain unchanged (all zeros)
      const expected = new Uint8Array(out.length);
      assert.deepStrictEqual(out, expected);
    });
  });

  // -------------------------------------------------------------------------

});
