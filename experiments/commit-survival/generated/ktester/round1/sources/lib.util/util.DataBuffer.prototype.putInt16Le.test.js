const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt16Le', function () {
  let buffer;

  beforeEach(function () {
    // Create a fresh DataBuffer before each test
    buffer = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // Cleanup reference
    buffer = null;
  });

  // Helper to get only the written portion of the buffer as hex
  function writtenHex(buf) {
    // toHex() returns the whole internal buffer (filled with zeros after the written part).
    // Slice it to the actual length that has been written.
    return buf.toHex().slice(0, buf.length() * 2);
  }

  // Compute the expected little‑endian hex representation that `putInt16Le`
  // will produce for a given input value.
  function expectedLittleEndianHex(value) {
    // Coerce to a number the same way `node-forge` does.
    // `Number(undefined)` and `Number({})` are NaN, which ends up as 0.
    let num = Number(value);
    if (!Number.isFinite(num)) {
      num = 0;
    }
    // Keep only the low 16 bits.
    num = num & 0xFFFF;

    // Little‑endian byte order: low byte first, then high byte.
    const low = (num & 0xFF).toString(16).padStart(2, '0');
    const high = ((num >> 8) & 0xFF).toString(16).padStart(2, '0');
    return low + high;
  }

  it('should write a positive 16‑bit integer in little‑endian order', function () {
    // 0x1234 should be stored as 0x34 0x12
    buffer.putInt16Le(0x1234);
    // Verify length increased by 2 bytes
    assert.strictEqual(buffer.length(), 2);
    // Verify raw bytes (only the written part)
    const hex = writtenHex(buffer); // should be '3412'
    assert.strictEqual(hex, '3412');
    // Verify reading back yields the original value
    const readBack = buffer.getInt16Le();
    assert.strictEqual(readBack, 0x1234);
  });

  it('should correctly handle the maximum unsigned 16‑bit value (0xFFFF)', function () {
    buffer.putInt16Le(0xFFFF);
    assert.strictEqual(buffer.length(), 2);
    const hex = writtenHex(buffer); // should be 'ffff'
    assert.strictEqual(hex, 'ffff');
    const readBack = buffer.getInt16Le();
    // DataView.getInt16 returns signed, so -1 is expected
    assert.strictEqual(readBack, -1);
  });

  it('should correctly handle a negative 16‑bit integer', function () {
    // -12345 in 16‑bit two’s complement is 0xCFC7
    buffer.putInt16Le(-12345);
    assert.strictEqual(buffer.length(), 2);
    const hex = writtenHex(buffer); // should be 'c7cf' (little‑endian)
    assert.strictEqual(hex, 'c7cf');
    const readBack = buffer.getInt16Le();
    assert.strictEqual(readBack, -12345);
  });

  it('should allow chaining and not affect subsequent writes', function () {
    // Chain multiple puts
    buffer.putInt16Le(0x0001).putInt16Le(0x0203);
    assert.strictEqual(buffer.length(), 4);
    // Expected little‑endian byte sequence: 01 00 03 02
    const hex = writtenHex(buffer);
    assert.strictEqual(hex, '01000302');
    // Read back values in order
    const first = buffer.getInt16Le();
    const second = buffer.getInt16Le();
    assert.strictEqual(first, 0x0001);
    assert.strictEqual(second, 0x0203);
  });

  it('should handle non‑numeric inputs without throwing (they are coerced to a number)', function () {
    const invalidCases = [
      { value: undefined, description: 'undefined' },
      { value: '1234',    description: 'string' },
      { value: {},        description: 'object' }
    ];

    invalidCases.forEach(testCase => {
      // Each call should not throw; the value is coerced to a number.
      buffer.putInt16Le(testCase.value);
      assert.strictEqual(buffer.length(), 2,
        `Length should be 2 after writing ${testCase.description}`);

      // Compute the expected hex based on how node-forge coerces the value.
      const expectedHex = expectedLittleEndianHex(testCase.value);
      const hex = writtenHex(buffer);
      assert.strictEqual(hex, expectedHex,
        `Hex output should be '${expectedHex}' for ${testCase.description}`);

      // Reset buffer for the next iteration.
      buffer = new node_forge.util.DataBuffer();
    });
  });

  it('should throw appropriate errors when internal state is corrupted', function () {
    // Corrupt the internal write pointer to a non‑numeric value.
    // This forces accommodate() to compute an invalid length and throw.
    buffer.write = 'abc';
    assert.throws(
      () => { buffer.putInt16Le(0); },
      // The error can be a TypeError or RangeError depending on the engine.
      err => err instanceof TypeError || err instanceof RangeError,
      'Expected error when buffer.write is corrupted'
    );
  });
});
