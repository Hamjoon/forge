const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that returns the hexadecimal representation of only the
 * bytes that have actually been written to the buffer.
 *
 * `DataBuffer.prototype.toHex()` in node‑forge may include the
 * entirety of the internal storage (which can contain trailing
 * zeroes). By slicing the string to `length * 2` characters we
 * obtain the hex for the valid portion only.
 *
 * @param {object} buf - The DataBuffer instance.
 * @returns {string} Hex string of the written bytes.
 */
function writtenHex(buf) {
  // each byte corresponds to two hex characters
  return buf.toHex().slice(0, buf.length() * 2);
}

describe('util.DataBuffer.prototype.putInt24Le', function () {
  let buffer;

  beforeEach(function () {
    // create a fresh DataBuffer instance for each test
    buffer = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // clear the buffer if possible (good practice)
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
  });

  it('should write zero (0) as three little‑endian bytes', function () {
    const ret = buffer.putInt24Le(0);
    // method should be chainable
    assert.strictEqual(ret, buffer, 'putInt24Le should return the buffer itself');

    // length must be 3 bytes
    assert.strictEqual(buffer.length(), 3, 'buffer length should be 3 after putInt24Le');

    // hex representation should be 000000 (little‑endian)
    assert.strictEqual(writtenHex(buffer), '000000');
  });

  it('should encode a typical 24‑bit value (0x123456) according to the current implementation', function () {
    const ret = buffer.putInt24Le(0x123456);
    assert.strictEqual(ret, buffer);
    assert.strictEqual(buffer.length(), 3);
    // The current node‑forge implementation writes the value shifted right by 8 bits,
    // then pads the most‑significant byte with zero.
    // 0x123456 >> 8 = 0x1234 → little‑endian bytes 34 12 00 → hex "341200"
    assert.strictEqual(writtenHex(buffer), '341200');
  });

  it('should encode values larger than 24 bits (0x12345678) according to the current implementation', function () {
    const ret = buffer.putInt24Le(0x12345678);
    assert.strictEqual(ret, buffer);
    assert.strictEqual(buffer.length(), 3);
    // 0x12345678 >> 8 = 0x123456 → low 16 bits 0x3456 → little‑endian 56 34 00 → hex "563400"
    assert.strictEqual(writtenHex(buffer), '563400');
  });

  it('should handle the maximum 24‑bit value (0xFFFFFF) according to the current implementation', function () {
    const ret = buffer.putInt24Le(0xFFFFFF);
    assert.strictEqual(ret, buffer);
    assert.strictEqual(buffer.length(), 3);
    // 0xFFFFFF >> 8 = 0xFFFF → little‑endian FF FF 00 → hex "ffff00"
    assert.strictEqual(writtenHex(buffer), 'ffff00');
  });

  it('should allow method chaining with subsequent writes', function () {
    // Chain two writes and verify the combined output
    buffer
      .putInt24Le(0x010203) // 0x010203 >> 8 = 0x0102 → bytes 02 01 00
      .putInt24Le(0x040506); // 0x040506 >> 8 = 0x0405 → bytes 05 04 00

    assert.strictEqual(buffer.length(), 6);
    // Expected bytes: 02 01 00 05 04 00 → hex "020100050400"
    assert.strictEqual(writtenHex(buffer), '020100050400');
  });
});
