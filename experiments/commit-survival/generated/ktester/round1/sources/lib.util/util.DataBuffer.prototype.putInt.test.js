const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to obtain a hex representation of only the bytes that have
 * actually been written to the buffer. Different versions of
 * `node-forge` expose the underlying data differently, so we handle the
 * common cases:
 *
 *   - If `buf.getBytes` is available we call it without a length argument,
 *     which returns exactly the bytes that have been written (and clears the
 *     buffer). This mirrors the behaviour of the original library.
 *
 *   - If the buffer stores raw bytes as a string (`buf.data`) we convert that.
 *
 *   - As a last resort we fall back to `buf.toHex()`.
 *
 * @param {Object} buf - An instance of a Forge buffer (e.g., created via
 *   `forge.util.createBuffer()`).
 * @returns {string} Hex string of the written bytes.
 */
function dataBufferToHex(buf) {
  // Preferred: use getBytes() which returns only the written bytes.
  if (typeof buf.getBytes === 'function') {
    const bytes = buf.getBytes(); // returns the written bytes and clears the buffer
    return node_forge.util.bytesToHex(bytes);
  }

  // If the buffer stores raw bytes as a string, convert that.
  if (typeof buf.data === 'string') {
    return node_forge.util.bytesToHex(buf.data);
  }

  // Fallback – use the original method (may include padding).
  return buf.toHex();
}

describe('util.DataBuffer.prototype.putInt', function () {
  let buf;

  beforeEach(function () {
    // Use the public API to create a buffer that includes the `putInt` method.
    buf = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // No explicit clearing is required; simply discard the reference.
    buf = null;
  });

  it('should write a 32‑bit integer in big‑endian order', function () {
    buf.putInt(0x01020304, 32);
    assert.strictEqual(dataBufferToHex(buf), '01020304');
  });

  it('should write a 24‑bit integer in big‑endian order', function () {
    buf.putInt(0x010203, 24);
    assert.strictEqual(dataBufferToHex(buf), '010203');
  });

  it('should write a 16‑bit integer in big‑endian order', function () {
    buf.putInt(0x0102, 16);
    assert.strictEqual(dataBufferToHex(buf), '0102');
  });

  it('should write an 8‑bit integer in big‑endian order', function () {
    buf.putInt(0x01, 8);
    assert.strictEqual(dataBufferToHex(buf), '01');
  });

  it('should return the buffer instance to allow chaining', function () {
    const ret = buf.putInt(0x0A, 8).putInt(0x0B0C, 16);
    assert.strictEqual(ret, buf);
    assert.strictEqual(dataBufferToHex(buf), '0a0b0c');
  });

  it('should throw an error for unsupported bit sizes', function () {
    assert.throws(() => {
      buf.putInt(0x01, 12); // 12 is not allowed
    }, /Only 8, 16, 24, or 32 bits supported/);
  });
});
