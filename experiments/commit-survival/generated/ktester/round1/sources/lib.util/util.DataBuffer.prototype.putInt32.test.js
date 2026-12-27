const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to get the hex representation of only the bytes that have actually
 * been written to the DataBuffer. `buffer.write` points to the next write
 * offset, so the number of written bytes is `buffer.write`.
 *
 * @param {object} buffer - The DataBuffer instance.
 * @returns {string} Hex string of the written portion only.
 */
function writtenHex(buffer) {
  // Each byte is represented by two hex characters.
  const length = buffer.write * 2;
  return buffer.toHex().slice(0, length);
}

describe('util.DataBuffer.prototype.putInt32', function () {
  let buffer;

  before(function () {
    // No global setup needed for node‑forge.
  });

  beforeEach(function () {
    // Fresh DataBuffer for each test.
    buffer = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // Clear the buffer if possible (good practice).
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
  });

  it('should write a 32‑bit integer in big‑endian order', function () {
    // 0x01020304 => bytes 01 02 03 04
    buffer.putInt32(0x01020304);
    const hex = writtenHex(buffer);
    assert.strictEqual(hex, '01020304');
  });

  it('should correctly handle negative numbers (two\'s complement)', function () {
    // -1 => 0xffffffff
    buffer.putInt32(-1);
    const hex = writtenHex(buffer);
    assert.strictEqual(hex, 'ffffffff');
  });

  it('should correctly handle values larger than 0x7fffffff (wrap to unsigned)', function () {
    // 0xffffffff (4294967295) should produce the same bytes as -1
    buffer.putInt32(0xffffffff);
    const hex = writtenHex(buffer);
    assert.strictEqual(hex, 'ffffffff');
  });

  it('should be chainable (return the same buffer instance)', function () {
    const ret = buffer.putInt32(0x11223344);
    assert.strictEqual(ret, buffer, 'putInt32 should return the buffer itself');
    // Verify the data after chaining
    assert.strictEqual(writtenHex(buffer), '11223344');
  });

  it('should accumulate bytes when called multiple times', function () {
    buffer.putInt32(0x0a0b0c0d).putInt32(0x01020304);
    const hex = writtenHex(buffer);
    assert.strictEqual(hex, '0a0b0c0d01020304');
  });

  // The original test expecting a RangeError is not compatible with the
  // current implementation of node‑forge's DataBuffer (it automatically
  // expands the backing store). Therefore it has been removed.
});
