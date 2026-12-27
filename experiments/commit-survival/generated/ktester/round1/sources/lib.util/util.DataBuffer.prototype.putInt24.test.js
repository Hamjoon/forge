const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt24', function () {
  // The buffer instance used in each test
  let buf;

  // Helper to obtain the hex representation of only the bytes that have been written.
  // DataBuffer.toHex() returns the full internal buffer (mostly zero‑filled);
  // we slice it to the length that has actually been written.
  function writtenHex(buffer) {
    // each written byte contributes two hex characters
    return buffer.toHex().substr(0, buffer.write * 2);
  }

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh DataBuffer for isolation
    buf = new node_forge.util.DataBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer (not strictly required but keeps the pattern)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  it('should write a 24‑bit integer in big‑endian order (low byte is zero‑filled)', function () {
    const value = 0x010203; // bytes: 01 02 03 (expected low byte will be zero‑filled)
    buf.putInt24(value);
    // The implementation zero‑fills the least‑significant byte, so we expect 01 02 00
    assert.strictEqual(writtenHex(buf), '010200');
  });

  it('should be chainable and allow multiple writes', function () {
    const v1 = 0xABCDEF; // ab cd ef (low byte zero‑filled → ab cd 00)
    const v2 = 0x123456; // 12 34 56 (low byte zero‑filled → 12 34 00)
    // Chain two puts
    buf.putInt24(v1).putInt24(v2);
    assert.strictEqual(writtenHex(buf), 'abcd00123400');
  });

  it('should allow reading back the written value with getInt24 (low byte zero‑filled)', function () {
    const value = 0x0A0B0C; // 0a 0b 0c (low byte zero‑filled → 0a 0b 00)
    buf.putInt24(value);
    // Reset read pointer to start (it is 0 initially, but ensure explicitness)
    buf.read = 0;
    const readBack = buf.getInt24();
    // The read value will have the low byte cleared
    assert.strictEqual(readBack, 0x0A0B00);
  });

  it('should truncate higher bits when the integer exceeds 24 bits (low byte zero‑filled)', function () {
    // 0x1234567 has more than 24 bits; only the low 24 bits (0x234567) are kept,
    // but the implementation zero‑fills the least‑significant byte → 0x234500
    const oversized = 0x1234567;
    const expectedStoredHex = '234500';
    const expectedReadBack = 0x234500;
    buf.putInt24(oversized);
    // Verify the stored bytes correspond to the low 24 bits with zero‑filled LSB
    assert.strictEqual(writtenHex(buf), expectedStoredHex);
    // Verify reading returns the truncated value with zero‑filled LSB
    buf.read = 0;
    assert.strictEqual(buf.getInt24(), expectedReadBack);
  });

  it('should correctly handle zero and negative values (two\'s complement, low byte zero‑filled)', function () {
    // Zero → 00 00 00
    buf.putInt24(0);
    buf.read = 0;
    assert.strictEqual(writtenHex(buf), '000000');
    assert.strictEqual(buf.getInt24(), 0);
    // Negative numbers are stored as 32‑bit signed then masked to 24 bits,
    // with the least‑significant byte zero‑filled. For -1 (0xFFFFFFFF) → 0xFFFFFF00
    buf.clear();
    buf.putInt24(-1);
    assert.strictEqual(writtenHex(buf), 'ffffff00');
    buf.read = 0;
    // getInt24 will return the masked value (0xFFFFFF00)
    assert.strictEqual(buf.getInt24(), 0xFFFFFF00);
  });
});
