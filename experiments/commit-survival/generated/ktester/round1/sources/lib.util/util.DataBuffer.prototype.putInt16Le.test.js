const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt16Le', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    buf = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clear the buffer (good practice, though not strictly needed)
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should write a 16‑bit integer in little‑endian order', function () {
    buf.putInt16Le(0x1234);
    // Expected byte order: 0x34 0x12 => hex string "3412"
    assert.strictEqual(buf.toHex(), '3412');
    // Length should be 2 bytes
    assert.strictEqual(buf.length(), 2);
  });

  it('should return the buffer instance for chaining', function () {
    const ret = buf.putInt16Le(0xABCD);
    assert.strictEqual(ret, buf, 'Method should return the same buffer instance');
    // Verify the content as well
    assert.strictEqual(buf.toHex(), 'cdab');
  });

  it('should correctly handle negative numbers (signed 16‑bit)', function () {
    // -1 as a signed 16‑bit integer is 0xFFFF
    buf.putInt16Le(-1);
    assert.strictEqual(buf.toHex(), 'ffff');
    assert.strictEqual(buf.length(), 2);
  });

  it('should append data on successive calls', function () {
    buf.putInt16Le(0x0001).putInt16Le(0x0203);
    // 0x0001 => 01 00, 0x0203 => 03 02 => combined hex "01000302"
    assert.strictEqual(buf.toHex(), '01000302');
    assert.strictEqual(buf.length(), 4);
  });

  it('should work with values that require sign‑extension', function () {
    // 0x8000 is the smallest negative number in signed 16‑bit (-32768)
    buf.putInt16Le(0x8000);
    // Little‑endian representation: 0x00 0x80 => "0080"
    assert.strictEqual(buf.toHex(), '0080');
    assert.strictEqual(buf.length(), 2);
  });

  it('should truncate values larger than 16 bits (overflow)', function () {
    // Only the low 16 bits are stored; 0x123456 => 0x3456
    buf.putInt16Le(0x123456);
    // Little‑endian: 0x56 0x34 => "5634"
    assert.strictEqual(buf.toHex(), '5634');
    assert.strictEqual(buf.length(), 2);
  });

  it('should coerce non‑integer numbers by truncating the fractional part', function () {
    // 0x1234.9 should be treated as 0x1234 (fractional part discarded)
    buf.putInt16Le(0x1234 + 0.9);
    assert.strictEqual(buf.toHex(), '3412');
    assert.strictEqual(buf.length(), 2);
  });

  it('should handle zero correctly', function () {
    buf.putInt16Le(0);
    assert.strictEqual(buf.toHex(), '0000');
    assert.strictEqual(buf.length(), 2);
  });

  it('should allow mixing with other DataBuffer write methods', function () {
    // Write a byte, then a little‑endian 16‑bit int, then another byte
    buf.putByte(0xAA).putInt16Le(0x1122).putByte(0xFF);
    // Expected order: AA 22 11 FF => hex "aa2211ff"
    assert.strictEqual(buf.toHex(), 'aa2211ff');
    assert.strictEqual(buf.length(), 4);
  });
});
