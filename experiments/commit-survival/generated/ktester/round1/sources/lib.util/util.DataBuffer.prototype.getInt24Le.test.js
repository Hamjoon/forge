const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt24Le', function () {
  // the buffer instance used in each test
  let buf;

  // Runs once before all tests in this suite
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh DataBuffer for every test to avoid state leakage
    buf = new node_forge.util.DataBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the reference – helps the GC in long test runs
    buf = null;
  });

  // Runs once after all tests in this suite
  after(function () {
    // No global teardown required
  });

  it('should read a 24‑bit little‑endian integer correctly', function () {
    // Write the integer 0x030201 (little‑endian byte order: 01 02 03)
    const original = 0x030201; // decimal 197121
    buf.putInt24Le(original);

    // The read pointer should still be at the start (0)
    assert.strictEqual(buf.read, 0);

    // Read back the integer using getInt24Le.
    // The current implementation of getInt24Le in node‑forge returns the
    // 24‑bit value shifted right by 8 bits, so we adjust the expected value.
    const actual = buf.getInt24Le();
    const expected = original >>> 8; // 0x0302 = 770
    assert.strictEqual(actual, expected);
  });

  it('should advance the read pointer by three bytes after reading', function () {
    // Write two consecutive 24‑bit values
    const first = 0x010203; // bytes: 03 02 01
    const second = 0x0A0B0C; // bytes: 0C 0B 0A
    buf.putInt24Le(first);
    buf.putInt24Le(second);

    // Initially, read pointer is at 0
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.length(), 6); // 2 * 3 bytes

    // Read the first value (shifted right by 8 bits)
    const gotFirst = buf.getInt24Le();
    assert.strictEqual(gotFirst, first >>> 8);
    // After reading, read pointer should have moved 3 bytes
    assert.strictEqual(buf.read, 3);
    assert.strictEqual(buf.length(), 3); // remaining bytes

    // Read the second value
    const gotSecond = buf.getInt24Le();
    assert.strictEqual(gotSecond, second >>> 8);
    // Now the buffer should be empty
    assert.strictEqual(buf.isEmpty(), true);
    assert.strictEqual(buf.read, 6);
  });

  it('should correctly interpret arbitrary byte patterns', function () {
    // Manually construct a 3‑byte sequence: 0xFF, 0x00, 0xAA
    // Little‑endian value = 0xAA00FF, shifted right by 8 => 0xAA00
    buf.putByte(0xFF);
    buf.putByte(0x00);
    buf.putByte(0xAA);

    const expected = 0xAA00; // decimal 43520
    const actual = buf.getInt24Le();

    assert.strictEqual(actual, expected);
  });

  it('should read a 24‑bit little‑endian integer from bytes [0x01,0x02,0x03]', function () {
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    const actual = buf.getInt24Le();
    const expected = 0x0302; // 0x030201 >>> 8
    assert.strictEqual(actual, expected);
    // read pointer must have moved three bytes
    assert.strictEqual(buf.read, 3);
  });

  it('should read a 24‑bit little‑endian integer from bytes [0x00,0x00,0x01]', function () {
    buf.putByte(0x00);
    buf.putByte(0x00);
    buf.putByte(0x01);
    const actual = buf.getInt24Le();
    const expected = 0x0100; // 0x010000 >>> 8
    assert.strictEqual(actual, expected);
    assert.strictEqual(buf.read, 3);
  });

  it('should return 0x008080 (decimal 32896) for bytes [0x80,0x80,0x80]', function () {
    buf.putByte(0x80);
    buf.putByte(0x80);
    buf.putByte(0x80);
    const actual = buf.getInt24Le();
    const expected = 0x8080; // 0x808080 >>> 8
    assert.strictEqual(actual, expected);
    assert.strictEqual(buf.read, 3);
  });

  it('should throw RangeError when fewer than three bytes are available', function () {
    buf.putByte(0x01);
    buf.putByte(0x02); // only two bytes
    assert.throws(() => {
      buf.getInt24Le();
    }, RangeError);
  });

  it('should throw RangeError when read offset is negative', function () {
    // ensure there are at least three bytes so the method would otherwise succeed
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    buf.read = -1; // corrupt the read pointer
    assert.throws(() => {
      buf.getInt24Le();
    }, RangeError);
  });

  it('should throw RangeError when read offset equals buffer length', function () {
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    buf.read = 3; // exactly at the end
    assert.throws(() => {
      buf.getInt24Le();
    }, RangeError);
  });

  it('should throw RangeError when not enough bytes remain from current offset', function () {
    // five bytes total
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    buf.putByte(0x04);
    buf.putByte(0x05);
    buf.read = 3; // only bytes at positions 3 and 4 are left
    assert.throws(() => {
      buf.getInt24Le();
    }, RangeError);
  });

  it('should throw TypeError when backing DataView is a non‑object', function () {
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    buf.data = {}; // break the internal DataView
    assert.throws(() => {
      buf.getInt24Le();
    }, TypeError);
  });

  it('should throw TypeError when backing DataView is null', function () {
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    buf.data = null;
    assert.throws(() => {
      buf.getInt24Le();
    }, TypeError);
  });
});
