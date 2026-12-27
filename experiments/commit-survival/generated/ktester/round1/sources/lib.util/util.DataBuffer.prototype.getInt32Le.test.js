const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt32Le', function () {
  // No global setup required for this suite
  before(function () {
    // runs once before the first test in this block
  });

  beforeEach(function () {
    // runs before each test in this block
  });

  afterEach(function () {
    // runs after each test in this block
  });

  after(function () {
    // runs once after the last test in this block
  });

  it('should read a 32‑bit little‑endian integer correctly', function () {
    // Bytes: 0x01 0x02 0x03 0x04  (little‑endian => 0x04030201)
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    buf.putByte(0x04);

    const val = buf.getInt32Le();
    // 0x04030201 = 67305985
    assert.strictEqual(val, 67305985);
    // after reading, the buffer should be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should handle negative numbers (signed 32‑bit)', function () {
    // Bytes: 0xFF 0xFF 0xFF 0xFF => -1 when interpreted as signed 32‑bit
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0xFF);
    buf.putByte(0xFF);
    buf.putByte(0xFF);
    buf.putByte(0xFF);

    const val = buf.getInt32Le();
    assert.strictEqual(val, -1);
  });

  it('should advance the read pointer after each read', function () {
    // Create buffer with two 32‑bit values: 0x11223344 and 0xAABBCCDD (little‑endian)
    const buf = new node_forge.util.DataBuffer();
    // First value: 0x44 0x33 0x22 0x11
    buf.putByte(0x44);
    buf.putByte(0x33);
    buf.putByte(0x22);
    buf.putByte(0x11);
    // Second value: 0xDD 0xCC 0xBB 0xAA
    buf.putByte(0xDD);
    buf.putByte(0xCC);
    buf.putByte(0xBB);
    buf.putByte(0xAA);

    const first = buf.getInt32Le();   // expect 0x11223344 = 287454020
    const second = buf.getInt32Le();  // expect 0xAABBCCDD = -1430532899 (signed)

    assert.strictEqual(first, 0x11223344);
    assert.strictEqual(second, -1430532899);
    // Buffer should now be empty
    assert.strictEqual(buf.isEmpty(), true);
  });
});
