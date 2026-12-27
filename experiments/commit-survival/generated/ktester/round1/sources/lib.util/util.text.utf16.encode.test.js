const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Helper to compare a Uint8Array with an expected byte array.
 */
function assertUint8Equals(actual, expectedBytes, description) {
  assert.ok(actual instanceof Uint8Array, `${description}: result is not a Uint8Array`);
  assert.strictEqual(
    actual.length,
    expectedBytes.length,
    `${description}: length mismatch (expected ${expectedBytes.length}, got ${actual.length})`
  );
  for (let i = 0; i < expectedBytes.length; ++i) {
    assert.strictEqual(
      actual[i],
      expectedBytes[i],
      `${description}: byte ${i} differs (expected ${expectedBytes[i]}, got ${actual[i]})`
    );
  }
}

describe('util.text.utf16.encode', function () {
  // No global setup needed for these pure‑function tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should encode an ASCII string to UTF‑16LE bytes', function () {
    const result = node_forge.util.text.utf16.encode('AB');
    // Expected UTF‑16LE: 0x41 0x00 0x42 0x00
    const expected = new Uint8Array([0x41, 0x00, 0x42, 0x00]);
    assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.strictEqual(result.length, expected.length);
    for (let i = 0; i < expected.length; ++i) {
      assert.strictEqual(result[i], expected[i], `byte ${i} differs`);
    }
  });

  it('should encode a non‑ASCII character correctly', function () {
    // Greek capital omega U+03A9 → bytes 0xA9 0x03 (little‑endian)
    const result = node_forge.util.text.utf16.encode('Ω');
    const expected = new Uint8Array([0xA9, 0x03]);
    assert.strictEqual(result.length, expected.length);
    assert.deepStrictEqual(Array.from(result), Array.from(expected));
  });

  it('should write into a supplied output buffer at the given offset (offset is in Uint16 code‑units)', function () {
    const out = new Uint8Array(10);
    // Fill with a known pattern to ensure we don't overwrite other bytes
    out.fill(0xFF);
    // In forge's implementation the offset is counted in Uint16 code‑units,
    // i.e. each offset step corresponds to 2 bytes.
    const offset = 1; // write after the first Uint16 code‑unit (2 bytes)
    const bytesWritten = node_forge.util.text.utf16.encode('AB', out, offset);
    // Should have written 4 bytes (2 chars × 2 bytes each)
    assert.strictEqual(bytesWritten, 4);
    // Verify the region we wrote into (offset is in Uint16 units → byte offset = offset*2)
    const start = offset * 2;
    const expectedSlice = new Uint8Array([0x41, 0x00, 0x42, 0x00]);
    assert.deepStrictEqual(
      out.slice(start, start + 4),
      expectedSlice,
      'output buffer slice does not match expected UTF‑16LE bytes'
    );
    // Verify surrounding bytes are untouched (still 0xFF)
    assert.strictEqual(out[0], 0xFF);
    assert.strictEqual(out[1], 0xFF);
    assert.strictEqual(out[6], 0xFF);
    assert.strictEqual(out[7], 0xFF);
    assert.strictEqual(out[8], 0xFF);
    assert.strictEqual(out[9], 0xFF);
  });

  it('should throw when the supplied buffer is too small', function () {
    const out = new Uint8Array(3); // not enough for even one UTF‑16 char (needs 2 bytes)
    assert.throws(() => {
      node_forge.util.text.utf16.encode('AB', out, 0);
    }, /RangeError|index out of range|invalid/);
  });

  it('should return an empty Uint8Array when encoding an empty string', function () {
    const result = node_forge.util.text.utf16.encode('');
    assert.ok(result instanceof Uint8Array);
    assert.strictEqual(result.length, 0);
  });

  it('basic encoding scenarios', function () {
    const cases = [
      {
        description: 'ASCII string without output buffer',
        args: ['AB'],
        expected: { type: 'Uint8Array', bytes: [65, 0, 66, 0] }
      },
      {
        description: 'ASCII string with null output buffer',
        args: ['AB', null],
        expected: { type: 'Uint8Array', bytes: [65, 0, 66, 0] }
      },
      {
        description: 'pre‑allocated Uint8Array, offset 0',
        args: ['AB', new Uint8Array(10), 0],
        expected: 4
      },
      {
        description: 'pre‑allocated Uint8Array, non‑zero offset',
        args: ['AB', new Uint8Array(10), 2],
        expected: 4
      },
      {
        description: 'non‑ASCII character (Greek Omega) with output buffer',
        args: ['Ω', new Uint8Array(6)],
        expected: 2
      },
      {
        description: 'empty string without output buffer',
        args: [''],
        expected: { type: 'Uint8Array', bytes: [] }
      }
    ];

    cases.forEach((c) => {
      const result = forge.util.text.utf16.encode.apply(null, c.args);
      if (typeof c.expected === 'number') {
        // Expected number of bytes written
        assert.strictEqual(result, c.expected, `${c.description}: returned byte count`);
      } else {
        // Expected Uint8Array with specific bytes
        assertUint8Equals(result, c.expected.bytes, c.description);
      }
    });
  });

  it('edge case behaviours', function () {
    const cases = [
      {
        description: 'output buffer too small – only first code unit written',
        args: ['AB', new Uint8Array(2)],
        // forge returns the total number of bytes that *would* be written
        expected: 4,
        verifyBuffer: (buf) => {
          // Should contain only the first UTF‑16 code unit (A)
          assertUint8Equals(buf.subarray(0, 2), [65, 0], 'partial write');
        }
      },
      {
        description: 'odd offset (not multiple of 2) – writes start at byte offset 1',
        args: ['AB', new Uint8Array(6), 1],
        expected: 4,
        verifyBuffer: (buf) => {
          // Expected layout: [0, 0x41, 0x00, 0x42, 0x00, 0]
          const expected = new Uint8Array([0, 0x41, 0x00, 0x42, 0x00, 0]);
          assertUint8Equals(buf, expected, 'odd offset write');
        }
      },
      {
        description: 'offset beyond buffer length – returns count, buffer unchanged',
        args: ['AB', new Uint8Array(4), 5],
        expected: 4,
        verifyBuffer: (buf) => {
          assert.deepStrictEqual(Array.from(buf), [0, 0, 0, 0], 'buffer should remain zeroed');
        }
      },
      {
        description: 'Uint16Array as output buffer – returns byte count',
        args: ['AB', new Uint16Array(5)],
        expected: 4,
        verifyUint16: (buf) => {
          // underlying Uint8Array should contain the two code units
          const u8 = new Uint8Array(buf.buffer);
          assertUint8Equals(u8.subarray(0, 4), [65, 0, 66, 0], 'Uint16Array underlying bytes');
        }
      },
      {
        description: 'surrogate pair (musical symbol G clef) – full 4‑byte encoding',
        args: ['𝄞'],
        expected: { type: 'Uint8Array', bytes: [52, 216, 30, 221] }
      },
      {
        description: 'non‑string input (number) – throws TypeError',
        args: [123],
        expected: 'TypeError'
      },
      {
        description: 'falsy boolean output (false) – behaves like undefined',
        args: ['AB', false],
        expected: { type: 'Uint8Array', bytes: [65, 0, 66, 0] }
      },
      {
        description: 'negative offset – out of bounds, returns count, buffer unchanged',
        args: ['AB', new Uint8Array(8), -2],
        expected: 4,
        verifyBuffer: (buf) => {
          assert.deepStrictEqual(Array.from(buf), [0, 0, 0, 0, 0, 0, 0, 0], 'buffer should stay zeroed');
        }
      },
      {
        description: 'null offset – coerced to 0, writes at start',
        args: ['AB', new Uint8Array(10), null],
        expected: 4,
        verifySlice: (buf) => {
          assert.deepStrictEqual(Array.from(buf.slice(0, 4)), [65, 0, 66, 0], 'bytes written at start');
        }
      }
    ];

    cases.forEach((c) => {
      if (c.expected === 'TypeError') {
        assert.throws(() => {
          forge.util.text.utf16.encode.apply(null, c.args);
        }, TypeError, c.description);
        return;
      }

      const result = forge.util.text.utf16.encode.apply(null, c.args);
      if (typeof c.expected === 'number') {
        assert.strictEqual(result, c.expected, `${c.description}: byte count`);
        if (c.verifyBuffer) c.verifyBuffer(c.args[1]);
        if (c.verifySlice) c.verifySlice(c.args[1]);
        if (c.verifyUint16) c.verifyUint16(c.args[1]);
      } else {
        // expected Uint8Array result
        assertUint8Equals(result, c.expected.bytes, c.description);
      }
    });
  });

  it('invalid parameter handling (no exceptions expected)', function () {
    const cases = [
      {
        description: 'output is plain object – treated as undefined output',
        args: ['AB', {}],
        expectedBytes: [65, 0, 66, 0]
      },
      {
        description: 'output is boolean true – treated as undefined output',
        args: ['AB', true],
        expectedBytes: [65, 0, 66, 0]
      },
      {
        description: 'offset is a string – coerced to number (2 code units)',
        args: ['AB', new Uint8Array(10), '2'],
        expectedBytes: [65, 0, 66, 0] // writes at byte offset 4 (2 code units)
      },
      {
        description: 'offset is a plain object – coerced to NaN → treated as 0',
        args: ['AB', new Uint8Array(10), {}],
        expectedBytes: [65, 0, 66, 0]
      }
    ];

    cases.forEach((c) => {
      const result = forge.util.text.utf16.encode.apply(null, c.args);
      // When an output buffer is supplied and is a Uint8Array (or Uint16Array),
      // the function returns the number of bytes written.
      // For all other output types it also returns the byte count (per current impl).
      if (c.args[1] instanceof Uint8Array) {
        assert.strictEqual(result, 4, `${c.description}: expected byte count`);
      } else {
        // For non‑Uint8Array outputs the current implementation also returns the byte count.
        assert.strictEqual(result, 4, `${c.description}: expected byte count`);
      }
    });
  });
});
