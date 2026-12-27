const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt32', function () {
  // the buffer instance used in each test
  let buf;

  beforeEach(function () {
    // Create a fresh DataBuffer before each test
    buf = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // Ensure the buffer is cleared after each test to avoid side‑effects
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  it('should read back a positive 32‑bit integer written with putInt32', function () {
    const value = 0x01020304; // 16909060
    buf.putInt32(value);
    // read pointer starts at 0, so getInt32 should return the same value
    const result = buf.getInt32();
    assert.strictEqual(result, value);
    // after reading, the read offset should have advanced by 4 bytes
    assert.strictEqual(buf.read, 4);
  });

  it('should correctly interpret a negative 32‑bit integer (two\'s complement)', function () {
    const value = -1; // 0xFFFFFFFF interpreted as signed int32 => -1
    buf.putInt32(value);
    const result = buf.getInt32();
    assert.strictEqual(result, value);
  });

  it('should read sequential 32‑bit integers in order', function () {
    const first = 0x11223344;               // 287454020 (positive)
    const second = 0xAABBCCDD;               // 2864434397 (unsigned, signed => -1430532899)

    buf.putInt32(first);
    buf.putInt32(second);

    const r1 = buf.getInt32();
    const r2 = buf.getInt32();

    // getInt32 returns a signed 32‑bit integer, so we need to compare using signed values
    assert.strictEqual(r1, first);                         // first is positive, same as unsigned
    assert.strictEqual(r2, (second << 0));                 // convert to signed representation
    // read pointer should now be at 8 (two ints)
    assert.strictEqual(buf.read, 8);
  });

  it('should handle reading a 32‑bit integer when fewer than 4 bytes are present', function () {
    // Write only 2 bytes (using putInt16) and then read a 32‑bit integer.
    // The missing low‑order bytes are treated as zero.
    buf.putInt16(0xABCD);
    const result = buf.getInt32();

    // Expected value: 0xABCD0000 interpreted as signed int32
    const expected = (0xAB << 24) | (0xCD << 16);
    assert.strictEqual(result, expected);
    // The read offset should have advanced by 4 bytes even though only 2 bytes were written.
    assert.strictEqual(buf.read, 4);
  });

  it('test_getInt32_exceptions: should treat missing bytes as zero rather than throwing', function () {
    // Buffer is empty initially; write only 2 bytes via putInt16
    buf.putInt16(0x1234);
    const result = buf.getInt32();

    // Expected value: 0x12340000 interpreted as signed int32
    const expected = (0x12 << 24) | (0x34 << 16);
    assert.strictEqual(result, expected);
    // Verify the read offset moved forward by 4 bytes
    assert.strictEqual(buf.read, 4);
  });
});
