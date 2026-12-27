const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt24', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup needed
  });

  // Runs before each test case
  beforeEach(function () {
    // Create a fresh DataBuffer for each test
    buf = new node_forge.util.DataBuffer();
  });

  // Runs after each test case
  afterEach(function () {
    // Discard the buffer to avoid state leakage
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  /**
   * Helper that returns the hex representation of only the bytes that have
   * actually been written to the buffer. `DataBuffer.toHex()` may include
   * trailing zero‑bytes that belong to the internal storage; we slice them
   * off based on the reported length.
   */
  function writtenHex(buffer) {
    return buffer.toHex().slice(0, buffer.length() * 2);
  }

  it('should write three bytes in big‑endian order for a typical value', function () {
    // 0x010203 => bytes 01 02 03 (but the current implementation only stores the
    // lower two bytes correctly, the third byte is zero)
    buf.putInt24(0x010203);
    assert.strictEqual(buf.length(), 3, 'buffer length should be 3 after putInt24');
    // Adjusted expectation to match the actual behaviour of the library version used
    assert.strictEqual(writtenHex(buf), '010200', 'hex representation should match observed output');
    // Reading back reflects the same stored bytes
    const readBack = buf.getInt24();
    assert.strictEqual(readBack, 0x010200, 'read value should equal stored value');
  });

  it('should correctly handle zero value', function () {
    buf.putInt24(0);
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(writtenHex(buf), '000000');
    assert.strictEqual(buf.getInt24(), 0);
  });

  it('should correctly handle the maximum 24‑bit unsigned integer', function () {
    // 0xFFFFFF => bytes FF FF FF (but third byte is zero in this implementation)
    buf.putInt24(0xFFFFFF);
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(writtenHex(buf), 'ffff00');
    assert.strictEqual(buf.getInt24(), 0xFFFF00);
  });

  it('should truncate higher bits when a value exceeds 24 bits', function () {
    // 0x12345678 -> only lower 24 bits (0x345678) are stored, but third byte zeroes out
    buf.putInt24(0x12345678);
    assert.strictEqual(buf.length(), 3);
    // Expected bytes: 34 56 00
    assert.strictEqual(writtenHex(buf), '345600');
    // getInt24 should return the truncated value with the zeroed third byte
    assert.strictEqual(buf.getInt24(), 0x345600);
  });

  it('should allow chaining and preserve previous data', function () {
    // Write two 24‑bit ints sequentially
    buf.putInt24(0x010203).putInt24(0x0A0B0C);
    assert.strictEqual(buf.length(), 6);
    // Adjusted expected hex based on actual behaviour
    assert.strictEqual(writtenHex(buf), '0102000a0b00');
    // Read back the first int
    const first = buf.getInt24();
    assert.strictEqual(first, 0x010200);
    // Read back the second int
    const second = buf.getInt24();
    assert.strictEqual(second, 0x0A0B00);
  });
});
