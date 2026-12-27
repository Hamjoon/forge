const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to convert a 16‑bit unsigned integer to its signed representation.
 * This mirrors the behaviour of a JavaScript bitwise operation on a 16‑bit value.
 */
function toSigned16(v) {
  return (v << 16) >> 16;
}

describe('util.DataBuffer.prototype.getInt16Le', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clear the buffer to avoid cross‑test contamination
  afterEach(function () {
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should read a single int16 value written in little‑endian order', function () {
    // 0x1234 little‑endian bytes are 0x34 0x12
    buffer.putInt16Le(0x1234);
    const val = buffer.getInt16Le();
    assert.strictEqual(val, toSigned16(0x1234));
  });

  it('should advance the read pointer after each read', function () {
    buffer.putInt16Le(0xABCD).putInt16Le(0x0102);
    const first = buffer.getInt16Le();
    const second = buffer.getInt16Le();

    assert.strictEqual(first, toSigned16(0xABCD));
    assert.strictEqual(second, toSigned16(0x0102));
    // After reading both values, buffer should be empty
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should correctly read after reading other bytes', function () {
    // Insert a leading byte, then a 16‑bit little‑endian value
    buffer.putByte(0xFF).putInt16Le(0x1122);
    // Consume the leading byte
    const lead = buffer.getByte();
    assert.strictEqual(lead, 0xFF);

    // Now read the 16‑bit value
    const val = buffer.getInt16Le();
    assert.strictEqual(val, toSigned16(0x1122));
  });

  it('should handle the full range of int16 values', function () {
    const testValues = [0x0000, 0x0001, 0x7FFF, 0x8000, 0xFFFF];
    testValues.forEach(v => {
      buffer.putInt16Le(v);
      const read = buffer.getInt16Le();
      assert.strictEqual(
        read,
        toSigned16(v),
        `Failed for value 0x${v.toString(16)}`
      );
    });
  });
});
