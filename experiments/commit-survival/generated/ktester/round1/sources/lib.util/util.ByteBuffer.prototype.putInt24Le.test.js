const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt24Le', function () {
  // the buffer instance used in each test
  let buf;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Create a fresh ByteBuffer before each test
    buf = new node_forge.util.ByteBuffer();
  });

  afterEach(function () {
    // Ensure the buffer is cleared after each test (good practice)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should write a 24‑bit integer in little‑endian order', function () {
    // 0x123456 -> bytes: 0x56 0x34 0x12
    buf.putInt24Le(0x123456);
    const hex = buf.toHex(); // hex string of the buffer contents
    assert.strictEqual(hex, '563412');
    // Length should be exactly 3 bytes
    assert.strictEqual(buf.length(), 3);
  });

  it('should correctly handle the value zero', function () {
    buf.putInt24Le(0);
    const hex = buf.toHex();
    assert.strictEqual(hex, '000000');
    assert.strictEqual(buf.length(), 3);
  });

  it('should correctly handle the maximum 24‑bit value (0xFFFFFF)', function () {
    buf.putInt24Le(0xFFFFFF);
    const hex = buf.toHex();
    assert.strictEqual(hex, 'ffffff');
    assert.strictEqual(buf.length(), 3);
  });

  it('should truncate values larger than 24 bits to the lower 24 bits', function () {
    // 0x12345678 -> lower 24 bits = 0x345678 -> bytes: 0x78 0x56 0x34
    buf.putInt24Le(0x12345678);
    const hex = buf.toHex();
    assert.strictEqual(hex, '785634');
    assert.strictEqual(buf.length(), 3);
  });

  it('should be chainable (return the buffer itself)', function () {
    const ret = buf.putInt24Le(0xABCDEF);
    assert.strictEqual(ret, buf);
  });

  it('should allow multiple sequential writes', function () {
    // Write two 24‑bit integers back‑to‑back
    buf.putInt24Le(0x010203).putInt24Le(0xA1B2C3);
    const hex = buf.toHex();
    // Expected order: first value bytes (03 02 01) then second (C3 B2 A1)
    assert.strictEqual(hex, '030201c3b2a1');
    assert.strictEqual(buf.length(), 6);
  });

  // -------------------------------------------------------------------------
  // Additional edge‑case tests (previously duplicated but with undefined `hex`)
  // -------------------------------------------------------------------------

  it('writes a normal 24‑bit positive integer (0x010203) in little‑endian order', function () {
    // 0x010203 -> bytes 0x03 0x02 0x01
    buf.putInt24Le(0x010203);
    assert.strictEqual(buf.toHex(), '030201');
    assert.strictEqual(buf.length(), 3);
  });

  it('writes zero correctly', function () {
    buf.putInt24Le(0);
    assert.strictEqual(buf.toHex(), '000000');
    assert.strictEqual(buf.length(), 3);
  });

  it('writes the maximum 24‑bit value (0xFFFFFF)', function () {
    buf.putInt24Le(0xFFFFFF);
    assert.strictEqual(buf.toHex(), 'ffffff');
    assert.strictEqual(buf.length(), 3);
  });

  it('truncates values larger than 24 bits to the lower 24 bits', function () {
    // 0x12345678 -> low 24 bits 0x345678 -> bytes 0x78 0x56 0x34
    buf.putInt24Le(0x12345678);
    assert.strictEqual(buf.toHex(), '785634');
    assert.strictEqual(buf.length(), 3);
  });

  it('handles a negative integer (-1) by using its two‑s complement low 24 bits', function () {
    // -1 -> 0xFFFFFFFF -> low 24 bits 0xFFFFFF
    buf.putInt24Le(-1);
    assert.strictEqual(buf.toHex(), 'ffffff');
    assert.strictEqual(buf.length(), 3);
  });

  it('truncates a non‑integer number (66051.9) to an integer before writing', function () {
    // 66051.9 -> 0x010203 after bitwise truncation
    buf.putInt24Le(66051.9);
    assert.strictEqual(buf.toHex(), '030201');
    assert.strictEqual(buf.length(), 3);
  });

  it('throws TypeError when a Symbol is passed as the integer argument', function () {
    assert.throws(() => {
      buf.putInt24Le(Symbol('test'));
    }, TypeError);
  });

  it('throws TypeError when a BigInt is passed as the integer argument', function () {
    // BigInt literals are not allowed in bitwise ops, should result in TypeError
    assert.throws(() => {
      buf.putInt24Le(10n);
    }, TypeError);
  });

  it('propagates an Error thrown during value conversion (valueOf)', function () {
    const badObj = {
      valueOf() {
        throw new Error('value error');
      }
    };
    assert.throws(() => {
      buf.putInt24Le(badObj);
    }, /value error/);
  });

  it('is chainable (returns the buffer instance)', function () {
    const ret = buf.putInt24Le(0xABCDEF);
    assert.strictEqual(ret, buf);
  });

  it('allows multiple sequential writes', function () {
    // First: 0x010203 -> 03 02 01
    // Second: 0xA1B2C3 -> C3 B2 A1
    buf.putInt24Le(0x010203).putInt24Le(0xA1B2C3);
    assert.strictEqual(buf.toHex(), '030201c3b2a1');
    assert.strictEqual(buf.length(), 6);
  });
});
