const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that returns the hexadecimal representation of only the
 * bytes that have actually been written to the DataBuffer.
 * `DataBuffer.prototype.toHex()` may include the full underlying
 * buffer (which can contain trailing zeroes), so we slice it to
 * the current length.
 *
 * @param {object} buf - A node-forge DataBuffer instance.
 * @returns {string} Hex string for the written portion only.
 */
function writtenHex(buf) {
  // Each byte is represented by two hex characters.
  return buf.toHex().slice(0, buf.length() * 2);
}

describe('util.DataBuffer.prototype.putInt16', function () {
  let buf;

  // Runs once before all tests in this block
  before(function () {
    // No global setup needed
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    buf = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests in this block
  after(function () {
    // No global teardown needed
  });

  it('should write a 16‑bit integer in big‑endian order', function () {
    // 0x1234 => bytes [0x12, 0x34]
    const value = 0x1234;
    buf.putInt16(value);

    // Verify length increased by 2 bytes
    assert.strictEqual(buf.length(), 2, 'buffer length should be 2 after putInt16');

    // Verify the stored bytes via getInt16 (signed) – should equal original value
    const readBack = buf.getInt16();
    assert.strictEqual(readBack, value, 'read back value should match written value');

    // Verify hex representation (only the written bytes)
    assert.strictEqual(writtenHex(buf), '1234', 'hex output should be "1234"');
  });

  it('should correctly handle signed 16‑bit values (e.g., -1)', function () {
    // -1 is represented as 0xFFFF in two’s complement
    const signedValue = -1;
    buf.putInt16(signedValue);

    // Length should be 2
    assert.strictEqual(buf.length(), 2, 'buffer length should be 2 after putInt16');

    // Reading back as signed int should give -1
    const readBack = buf.getInt16();
    assert.strictEqual(readBack, signedValue, 'read back signed value should be -1');

    // Hex should be "ffff"
    assert.strictEqual(writtenHex(buf), 'ffff', 'hex output should be "ffff"');
  });

  it('should return the buffer instance to allow chaining', function () {
    const ret = buf.putInt16(0xABCD);
    assert.strictEqual(ret, buf, 'putInt16 should return the same buffer instance');

    // Chain another call to ensure chaining works
    buf.putInt16(0x1234).putInt16(0x5678);

    // Now buffer should contain three 16‑bit values (6 bytes)
    assert.strictEqual(buf.length(), 6, 'buffer length should be 6 after three putInt16 calls');

    // Verify the sequence of bytes via hex (only the written portion)
    assert.strictEqual(writtenHex(buf), 'abcd12345678', 'hex output should reflect the chained values');
  });

  it('should throw RangeError when write offset is negative', function () {
    // Manually corrupt the internal write pointer
    buf.write = -1;

    // Expect DataView.setInt16 to throw a RangeError due to negative offset
    assert.throws(() => {
      buf.putInt16(0x1234);
    }, RangeError, 'putInt16 should throw RangeError when write offset is negative');
  });
});
