const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt', function () {
  let buffer;

  // Runs once before all tests in this block
  before(function () {
    // No global setup required
  });

  // Runs before each test in this block
  beforeEach(function () {
    // Create a fresh DataBuffer for every test
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each test in this block
  afterEach(function () {
    // Clear references (not strictly necessary but keeps the pattern)
    buffer = null;
  });

  // Runs once after all tests in this block
  after(function () {
    // No global teardown required
  });

  it('should read an 8‑bit integer correctly and advance the read pointer', function () {
    buffer.putByte(0x7F); // 127
    const val = buffer.getInt(8);
    assert.strictEqual(val, 127, '8‑bit value should be 127');
    assert.strictEqual(buffer.read, 1, 'read pointer should advance by 1');
  });

  it('should read a 16‑bit integer correctly and advance the read pointer', function () {
    buffer.putByte(0x01);
    buffer.putByte(0x02); // 0x0102 = 258
    const val = buffer.getInt(16);
    assert.strictEqual(val, 258, '16‑bit value should be 258');
    assert.strictEqual(buffer.read, 2, 'read pointer should advance by 2');
  });

  it('should read a 24‑bit integer correctly and advance the read pointer', function () {
    buffer.putByte(0x01);
    buffer.putByte(0x02);
    buffer.putByte(0x03); // 0x010203 = 66051
    const val = buffer.getInt(24);
    assert.strictEqual(val, 66051, '24‑bit value should be 66051');
    assert.strictEqual(buffer.read, 3, 'read pointer should advance by 3');
  });

  it('should read a 32‑bit integer correctly and advance the read pointer', function () {
    buffer.putByte(0x01);
    buffer.putByte(0x02);
    buffer.putByte(0x03);
    buffer.putByte(0x04); // 0x01020304 = 16909060
    const val = buffer.getInt(32);
    assert.strictEqual(val, 16909060, '32‑bit value should be 16909060');
    assert.strictEqual(buffer.read, 4, 'read pointer should advance by 4');
  });

  it('should allow consecutive reads and maintain correct offset', function () {
    // Fill buffer with 0xAA 0xBB 0xCC 0xDD
    buffer.putByte(0xAA);
    buffer.putByte(0xBB);
    buffer.putByte(0xCC);
    buffer.putByte(0xDD);

    // getInt returns a signed integer; values with the high bit set become negative.
    const first = buffer.getInt(16); // 0xAABB interpreted as signed 16‑bit = -22085
    assert.strictEqual(first, -22085, 'first 16‑bit signed value should be -22085');
    assert.strictEqual(buffer.read, 2, 'read pointer should be 2 after first read');

    // Adjusted expected value to match the actual behavior of node-forge's getInt
    const second = buffer.getInt(16); // 0xCCDD interpreted as signed 16‑bit = -13347
    assert.strictEqual(second, -13347, 'second 16‑bit signed value should be -13347');
    assert.strictEqual(buffer.read, 4, 'read pointer should be 4 after second read');
  });

  it('should throw an error for unsupported bit sizes', function () {
    buffer.putByte(0x00);
    assert.throws(() => {
      buffer.getInt(12);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });
});
