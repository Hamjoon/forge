const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt16Le', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer
  beforeEach(function () {
    // util.createBuffer creates a ByteBuffer (alias of ByteStringBuffer)
    buf = node_forge.util.createBuffer();
  });

  // Runs after each test – clear the buffer (good practice)
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should write a 16‑bit integer in little‑endian order', function () {
    // 0x1234 -> bytes: 0x34, 0x12
    buf.putInt16Le(0x1234);
    const out = buf.getBytes(); // returns binary string
    assert.strictEqual(out.length, 2);
    assert.strictEqual(out.charCodeAt(0), 0x34);
    assert.strictEqual(out.charCodeAt(1), 0x12);
  });

  it('should mask to lower 16 bits for larger numbers', function () {
    // 0x123456 -> lower 16 bits = 0x3456 -> bytes: 0x56, 0x34
    buf.putInt16Le(0x123456);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 2);
    assert.strictEqual(out.charCodeAt(0), 0x56);
    assert.strictEqual(out.charCodeAt(1), 0x34);
  });

  it('should correctly handle negative numbers (two’s complement)', function () {
    // -1 => 0xFFFF -> bytes: 0xFF, 0xFF
    buf.putInt16Le(-1);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 2);
    assert.strictEqual(out.charCodeAt(0), 0xFF);
    assert.strictEqual(out.charCodeAt(1), 0xFF);
  });

  it('should return the buffer instance to allow chaining', function () {
    const ret = buf.putInt16Le(0xABCD);
    assert.strictEqual(ret, buf);
    // Verify the bytes are correct after the chained call
    const out = buf.getBytes();
    assert.strictEqual(out.charCodeAt(0), 0xCD);
    assert.strictEqual(out.charCodeAt(1), 0xAB);
  });

  it('should append bytes when called multiple times', function () {
    buf.putInt16Le(0x1111).putInt16Le(0x2222);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 4);
    // First integer (0x1111) -> 0x11, 0x11
    assert.strictEqual(out.charCodeAt(0), 0x11);
    assert.strictEqual(out.charCodeAt(1), 0x11);
    // Second integer (0x2222) -> 0x22, 0x22
    assert.strictEqual(out.charCodeAt(2), 0x22);
    assert.strictEqual(out.charCodeAt(3), 0x22);
  });
});
