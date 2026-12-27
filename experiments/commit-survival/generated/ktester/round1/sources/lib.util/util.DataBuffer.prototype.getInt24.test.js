const assert = require('assert');
const forge = require('node-forge');

describe('util.ByteStringBuffer.prototype.getInt24', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh ByteStringBuffer instance
  beforeEach(function () {
    buf = new forge.util.ByteStringBuffer();
  });

  // Runs after each test – clear the reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should read a 24‑bit big‑endian integer correctly', function () {
    // 0x010203 = 66051
    buf.putByte(0x01).putByte(0x02).putByte(0x03);
    const val = buf.getInt24();
    assert.strictEqual(val, 0x010203);
    // ensure the read pointer advanced by 3 bytes
    assert.strictEqual(buf.read, 3);
  });

  it('should handle the maximum 24‑bit value (0xFFFFFF)', function () {
    buf.putByte(0xFF).putByte(0xFF).putByte(0xFF);
    const val = buf.getInt24();
    assert.strictEqual(val, 0xFFFFFF);
    assert.strictEqual(buf.read, 3);
  });

  it('should correctly read successive 24‑bit integers', function () {
    // First integer: 0x112233, second: 0x445566
    buf.putByte(0x11).putByte(0x22).putByte(0x33)
       .putByte(0x44).putByte(0x55).putByte(0x66);

    const first = buf.getInt24();
    const second = buf.getInt24();

    assert.strictEqual(first, 0x112233);
    assert.strictEqual(second, 0x445566);
    // After two reads, pointer should be at 6
    assert.strictEqual(buf.read, 6);
  });

  it('should work when the buffer is created from an ArrayBuffer', function () {
    // Create an ArrayBuffer containing 0xAA,0xBB,0xCC
    const arr = new Uint8Array([0xAA, 0xBB, 0xCC]).buffer;
    // ByteStringBuffer can be constructed from a string; we need to convert
    // the ArrayBuffer to a binary string first.
    const binaryString = String.fromCharCode.apply(
      null,
      new Uint8Array(arr)
    );
    const bufFromArray = new forge.util.ByteStringBuffer(binaryString);
    const val = bufFromArray.getInt24();
    assert.strictEqual(val, 0xAABBCC);
    assert.strictEqual(bufFromArray.read, 3);
  });

  it('should handle reading past the end of the buffer gracefully', function () {
    // Buffer with only two bytes – getInt24 will try to read three.
    // The implementation pads missing bytes with zero, resulting in
    // (0x01 << 16) | (0x02 << 8) = 0x010200.
    buf.putByte(0x01).putByte(0x02);
    const val = buf.getInt24();
    assert.strictEqual(val, 0x010200);
    // Read pointer should still have been incremented by 3
    assert.strictEqual(buf.read, 3);
  });
});
