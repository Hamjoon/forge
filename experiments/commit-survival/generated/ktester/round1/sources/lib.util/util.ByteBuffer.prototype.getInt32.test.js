const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt32', function () {
  let buf;

  // Create a fresh ByteBuffer before each test
  beforeEach(function () {
    // util.createBuffer returns a ByteBuffer (alias of ByteStringBuffer)
    buf = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // Ensure the buffer is cleared after each test to avoid cross‑test contamination
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  it('should read a single big‑endian 32‑bit integer correctly', function () {
    // Bytes: 0x12 0x34 0x56 0x78 => 0x12345678 = 305419896
    buf.putBytes(String.fromCharCode(0x12, 0x34, 0x56, 0x78));
    const value = buf.getInt32();
    assert.strictEqual(value, 0x12345678);
    // After reading, the buffer should be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should advance the read pointer after each getInt32 call', function () {
    // Two consecutive 32‑bit integers:
    //   0x01020304 and 0xAABBCCDD
    buf.putBytes(
      String.fromCharCode(0x01, 0x02, 0x03, 0x04) +
      String.fromCharCode(0xAA, 0xBB, 0xCC, 0xDD)
    );

    const first = buf.getInt32();
    const second = buf.getInt32();

    assert.strictEqual(first, 0x01020304);
    // getInt32 returns a signed 32‑bit integer, so values > 0x7fffffff become negative
    assert.strictEqual(second, -1430532899); // 0xAABBCCDD interpreted as signed
    // Buffer should be empty after both reads
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly interpret a signed 32‑bit integer (negative value)', function () {
    // Bytes: 0xFF 0xFF 0xFF 0xFF => -1 when interpreted as signed 32‑bit
    buf.putBytes(String.fromCharCode(0xFF, 0xFF, 0xFF, 0xFF));
    const value = buf.getInt32();
    // In JavaScript bitwise ops produce signed 32‑bit numbers
    assert.strictEqual(value, -1);
  });

  it('should return a deterministic value when reading past the end of the buffer', function () {
    // Only three bytes – insufficient for a 32‑bit read
    buf.putBytes(String.fromCharCode(0x00, 0x01, 0x02));
    const value = buf.getInt32();
    // node‑forge's getInt32 uses charCodeAt; missing byte yields NaN which becomes 0 in bitwise ops.
    // Expected value: 0x00 0x01 0x02 0x00 => 0x00010200 = 66048
    assert.strictEqual(value, 66048);
  });

  it('should read a simple 4‑byte big‑endian value (0x01 0x02 0x03 0x04)', function () {
    // Expected value: (1<<24)|(2<<16)|(3<<8)|4 = 16909060
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03, 0x04));
    const value = buf.getInt32();
    assert.strictEqual(value, 16909060);
  });

  it('should throw TypeError when internal data is null', function () {
    // Corrupt the buffer by setting its internal `data` to null
    buf.data = null;
    // The method will attempt to call `charCodeAt` on null, which throws TypeError
    assert.throws(() => {
      buf.getInt32();
    }, TypeError);
  });
});
