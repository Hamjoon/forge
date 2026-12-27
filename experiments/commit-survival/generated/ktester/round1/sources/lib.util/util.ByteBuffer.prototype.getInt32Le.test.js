const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

describe('util.ByteBuffer.prototype.getInt32Le', function () {
  let buf;

  // Create a fresh ByteBuffer before each test
  beforeEach(function () {
    // util.createBuffer returns a ByteBuffer (alias of ByteStringBuffer)
    buf = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // Explicitly clear the buffer (not strictly required but keeps the pattern)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  it('should read a 32‑bit little‑endian integer that was written with putInt32Le', function () {
    // Write a known 32‑bit value
    const value = 0x01020304; // decimal 16909060
    buf.putInt32Le(value);

    // Reset read pointer to start (putInt32Le leaves read at 0)
    // getInt32Le should return the same value
    const result = buf.getInt32Le();

    assert.strictEqual(result, value);
  });

  it('should correctly interpret raw bytes as little‑endian integer', function () {
    // Manually put 8 bytes: 0x01 0x02 0x03 0x04 0x05 0x06 0x07 0x08
    const raw = String.fromCharCode(
      0x01, 0x02, 0x03, 0x04,
      0x05, 0x06, 0x07, 0x08
    );
    buf.putBytes(raw);

    // First 4 bytes interpreted little‑endian -> 0x04030201
    const first = buf.getInt32Le();
    assert.strictEqual(first, 0x04030201);

    // Next 4 bytes interpreted little‑endian -> 0x08070605
    const second = buf.getInt32Le();
    assert.strictEqual(second, 0x08070605);
  });

  it('should advance the read pointer after each call', function () {
    // Write two 32‑bit values
    buf.putInt32Le(0x11223344);
    buf.putInt32Le(0xAABBCCDD);

    // First read
    const first = buf.getInt32Le();
    assert.strictEqual(first, 0x11223344);

    // Verify that the internal read pointer moved forward
    // The next call should give the second value (signed representation)
    const second = buf.getInt32Le();
    // 0xAABBCCDD as a signed 32‑bit integer is -1430532899
    assert.strictEqual(second, -1430532899);
  });

  it('should work with values that exceed signed 32‑bit range (treated as unsigned)', function () {
    // 0xFFFFFFFF = 4294967295 (all bits set)
    buf.putInt32Le(0xFFFFFFFF);
    const result = buf.getInt32Le();

    // JavaScript bitwise ops return signed 32‑bit, so the result will be -1.
    // The method uses XOR and left‑shift, which also yields a signed 32‑bit.
    // Therefore we assert the signed representation.
    assert.strictEqual(result, -1);
  });
});
