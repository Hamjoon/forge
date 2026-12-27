const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt24', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer
  beforeEach(function () {
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clean up reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should write a 24‑bit integer in big‑endian order', function () {
    // 0x112233 => bytes 0x11, 0x22, 0x33
    buf.putInt24(0x112233);
    // toHex converts the internal binary string to a hex representation
    assert.strictEqual(buf.toHex(), '112233');
  });

  it('should return the buffer instance to allow chaining', function () {
    const ret = buf.putInt24(0x010203);
    assert.strictEqual(ret, buf, 'Method should return the same buffer instance');
    // chaining test – call another method after putInt24
    ret.putByte(0xFF);
    assert.strictEqual(buf.toHex(), '010203ff');
  });

  it('should correctly truncate values larger than 24 bits', function () {
    // 0x12345678 -> lower 24 bits are 0x345678
    buf.putInt24(0x12345678);
    assert.strictEqual(buf.toHex(), '345678');
  });

  it('should handle zero correctly', function () {
    buf.putInt24(0);
    assert.strictEqual(buf.toHex(), '000000');
  });

  it('should work after previous writes (buffer concatenation)', function () {
    // Write some initial data
    buf.putByte(0xAA).putByte(0xBB);
    // Then write a 24‑bit integer
    buf.putInt24(0x112233);
    // Expected sequence: AA BB 11 22 33
    assert.strictEqual(buf.toHex(), 'aabb112233');
  });

    it('should correctly encode negative numbers (two‑s complement)', function () {
        // -1 in 24‑bit two’s complement is 0xFFFFFF
        buf.putInt24(-1);
        assert.strictEqual(buf.toHex(), 'ffffff');
    
        // -0x123456 should become 0xEDCBAA (24‑bit two’s complement)
        buf.clear();
        buf.putInt24(-0x123456);
        assert.strictEqual(buf.toHex(), 'edcbaa');
      });
});
