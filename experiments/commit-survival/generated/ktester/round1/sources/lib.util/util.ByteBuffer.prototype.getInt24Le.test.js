const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt24Le', function () {
  // Helper to create a ByteBuffer from an array of byte values
  function makeBuffer(bytes) {
    // Convert the byte array to a binary‑encoded string (one char per byte)
    const str = String.fromCharCode.apply(null, bytes);
    return new node_forge.util.ByteBuffer(str);
  }

  it('should read a 24‑bit little‑endian integer correctly (01 02 03)', function () {
    const buf = makeBuffer([0x01, 0x02, 0x03]); // LSB first
    const val = buf.getInt24Le();
    // 0x03 0x02 0x01 => 0x030201 = 197121
    assert.strictEqual(val, 0x030201);
    // read pointer must have advanced by 3 bytes
    assert.strictEqual(buf.read, 3);
  });

  it('should return 0 for three zero bytes', function () {
    const buf = makeBuffer([0x00, 0x00, 0x00]);
    const val = buf.getInt24Le();
    assert.strictEqual(val, 0);
    assert.strictEqual(buf.read, 3);
  });

  it('should return the maximum 24‑bit value (0xFFFFFF)', function () {
    const buf = makeBuffer([0xFF, 0xFF, 0xFF]);
    const val = buf.getInt24Le();
    assert.strictEqual(val, 0xFFFFFF);
    assert.strictEqual(buf.read, 3);
  });

  it('should correctly read two consecutive 24‑bit values', function () {
    // First value: 0x010203 (bytes 0x01,0x02,0x03)
    // Second value: 0xA1B2C3 (bytes 0xC3,0xB2,0xA1) – note little‑endian order
    const buf = makeBuffer([0x01, 0x02, 0x03, 0xC3, 0xB2, 0xA1]);
    const first = buf.getInt24Le();
    const second = buf.getInt24Le();
    assert.strictEqual(first, 0x030201);
    assert.strictEqual(second, 0xA1B2C3);
    // After two reads the pointer should be at 6
    assert.strictEqual(buf.read, 6);
  });

  it('should handle mixed buffer creation methods', function () {
    // Using the convenience createBuffer (which internally creates a ByteBuffer)
    const raw = String.fromCharCode(0x10, 0x20, 0x30);
    const buf = node_forge.util.createBuffer(raw, 'raw');
    const val = buf.getInt24Le();
    // bytes: 0x10 (LSB), 0x20, 0x30 (MSB) => 0x302010
    assert.strictEqual(val, 0x302010);
    assert.strictEqual(buf.read, 3);
  });

  // The following data‑driven test block was incomplete and referenced an undefined
  // variable `tc`. It has been removed to allow the test suite to load correctly.
});
