const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt16', function () {
  let buffer;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // createBuffer returns a ByteBuffer (ByteStringBuffer) instance
    buffer = node_forge.util.createBuffer();
  });

  afterEach(function () {
    buffer = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should read a big‑endian uint16 correctly and advance the read pointer', function () {
    // Write the value 0xABCD (43981 decimal) in big‑endian order
    buffer.putInt16(0xABCD);
    // At this point, read pointer is still 0
    assert.strictEqual(buffer.read, 0);
    // Read the value back
    const val = buffer.getInt16();
    // Verify the value matches what was written
    assert.strictEqual(val, 0xABCD);
    // Verify that the read pointer advanced by 2 bytes
    assert.strictEqual(buffer.read, 2);
  });

  it('should allow sequential reads of multiple uint16 values', function () {
    // Write three consecutive uint16 values
    const values = [0x1234, 0xFFFF, 0x0001];
    values.forEach(v => buffer.putInt16(v));

    // Read them back one by one
    values.forEach((expected, idx) => {
      const actual = buffer.getInt16();
      assert.strictEqual(actual, expected, `value at index ${idx} mismatch`);
      // After each read, the read pointer should be 2 * (idx + 1)
      assert.strictEqual(buffer.read, 2 * (idx + 1));
    });
  });

  it('should return 0 when reading beyond the buffer length (out‑of‑bounds)', function () {
    // Buffer is empty – no bytes have been written
    const result = buffer.getInt16();
    // The implementation returns 0 when there is not enough data
    assert.strictEqual(result, 0, 'Expected 0 when reading past end of buffer');
    // The read pointer should still have advanced by 2 (as the method adds 2)
    assert.strictEqual(buffer.read, 2);
  });

  it('should correctly interpret signed values as unsigned (wrap‑around)', function () {
    // Write a value that would be negative if interpreted as signed 16‑bit
    // For example, 0x8000 = 32768 decimal (the sign bit set)
    buffer.putInt16(0x8000);
    const val = buffer.getInt16();
    // The method returns the unsigned representation
    assert.strictEqual(val, 0x8000);
  });

  it('should not interfere with getInt16Le (little‑endian) behavior', function () {
    // Write the same value using little‑endian helper for comparison
    buffer.putInt16Le(0xABCD);
    // Reset read pointer to 0 manually (since we just wrote)
    buffer.read = 0;
    // Now read using the little‑endian method and ensure it matches the original value
    const leVal = buffer.getInt16Le();
    assert.strictEqual(leVal, 0xABCD);
    // Write the value again in big‑endian and read with getInt16
    buffer.clear();
    buffer.putInt16(0xABCD);
    const beVal = buffer.getInt16();
    assert.strictEqual(beVal, 0xABCD);
  });

  it('ByteStringBuffer.getInt16 – reads two bytes 0x01,0x02 as 0x0102 (258)', function () {
    // Populate buffer with the exact byte sequence described in the JSON case
    buffer.putByte(0x01);
    buffer.putByte(0x02);
    // Ensure the read pointer starts at 0
    assert.strictEqual(buffer.read, 0);
    // Perform the read
    const result = buffer.getInt16();
    // Expected value is 0x0102 == 258
    assert.strictEqual(result, 258);
    // Verify that the read pointer moved forward by 2 bytes
    assert.strictEqual(buffer.read, 2);
  });
});
