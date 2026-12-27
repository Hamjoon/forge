const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt24', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    // forge.util.createBuffer returns a ByteBuffer (the same object that
    // node-forge calls a DataBuffer). Using the factory avoids the need to
    // pass an encoding argument that the constructor no longer accepts.
    buf = forge.util.createBuffer();
  });

  // Runs after each test – clear references
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should correctly read a 24‑bit big‑endian integer', function () {
    // 0x010203 = 66051
    buf.putInt24(0x010203);
    const val = buf.getInt24();
    assert.strictEqual(val, 0x010203);
    // ensure the read pointer advanced by 3 bytes
    assert.strictEqual(buf.read, 3);
  });

  it('should handle the maximum 24‑bit value (0xFFFFFF)', function () {
    // 0xFFFFFF = 16777215 (unsigned 24‑bit)
    buf.putInt24(0xFFFFFF);
    const val = buf.getInt24();
    assert.strictEqual(val, 0xFFFFFF);
    assert.strictEqual(buf.read, 3);
  });

  it('should correctly read after reading preceding bytes', function () {
    // Put a leading byte, then a 24‑bit integer
    buf.putByte(0xAA);          // first byte (0xAA)
    buf.putInt24(0x112233);    // next three bytes
    // Read the leading byte
    const first = buf.getByte();
    assert.strictEqual(first, 0xAA);
    // Now read the 24‑bit integer
    const second = buf.getInt24();
    assert.strictEqual(second, 0x112233);
    // Verify total bytes consumed
    assert.strictEqual(buf.read, 4);
  });

  it('should work when the buffer is created from a raw binary string', function () {
    // Manually create a binary string representing 0xA1B2C3
    const raw = String.fromCharCode(0xA1, 0xB2, 0xC3);
    // Use the factory to create a buffer from the raw string
    const rawBuf = forge.util.createBuffer(raw);
    const val = rawBuf.getInt24();
    // Expect the full 24‑bit value
    assert.strictEqual(val, 0xA1B2C3);
    // read pointer should now be at the end of the buffer
    assert.strictEqual(rawBuf.read, 3);
  });

  it('DataBuffer.getInt24 – normal positive values', function () {
    // put three bytes 0x01,0x02,0x03 (big‑endian)
    buf.putInt24(0x010203);
    const val = buf.getInt24();
    assert.strictEqual(val, 0x010203, 'Returned value should match the encoded integer');
    assert.strictEqual(buf.read, 3, 'Read pointer must advance by 3 bytes');
  });

  it('DataBuffer.getInt24 – handling maximum 24‑bit value', function () {
    buf.putInt24(0xFFFFFF);
    const val = buf.getInt24();
    assert.strictEqual(val, 0xFFFFFF, 'Maximum 24‑bit value should be read correctly');
    assert.strictEqual(buf.read, 3, 'Read pointer must advance by 3 bytes');
  });

  it('DataBuffer.getInt24 – handling signed 16‑bit part', function () {
    // Directly insert the raw bytes
    const raw = String.fromCharCode(0xFF, 0xFE, 0xFD);
    const rawBuf = forge.util.createBuffer(raw);
    const val = rawBuf.getInt24();
    // Unsigned interpretation (node‑forge returns unsigned)
    assert.strictEqual(val, 0xFFFEFD, 'Unsigned 24‑bit interpretation should be correct');
    assert.strictEqual(rawBuf.read, 3, 'Read pointer must advance by 3 bytes');
  });

  it('DataBuffer.getInt24 – read pointer advancement', function () {
    // six bytes: 0x01 0x02 0x03 0xAA 0xBB 0xCC
    const raw = String.fromCharCode(0x01, 0x02, 0x03, 0xAA, 0xBB, 0xCC);
    const rawBuf = forge.util.createBuffer(raw);

    // first 24‑bit integer
    const first = rawBuf.getInt24();
    assert.strictEqual(first, 0x010203, 'First integer should be 0x010203');
    assert.strictEqual(rawBuf.read, 3, 'Read pointer after first call should be 3');

    // second 24‑bit integer
    const second = rawBuf.getInt24();
    assert.strictEqual(second, 0xAABBCC, 'Second integer should be 0xAABBCC');
    assert.strictEqual(rawBuf.read, 6, 'Read pointer after second call should be 6');
  });

  it('DataBuffer.getInt24 – insufficient bytes (error path)', function () {
    // two bytes only
    const raw = String.fromCharCode(0x01, 0x02);
    const rawBuf = forge.util.createBuffer(raw);

    assert.throws(() => rawBuf.getInt24(), Error,
      'Calling getInt24 with <3 bytes should throw an Error');
  });

  it('DataBuffer.getInt24 – mixed use after partial reads', function () {
    // four bytes: 0x01 0x02 0x03 0x04
    const raw = String.fromCharCode(0x01, 0x02, 0x03, 0x04);
    const rawBuf = forge.util.createBuffer(raw);

    // consume first two bytes via getInt16
    const int16 = rawBuf.getInt16();
    assert.strictEqual(int16, 0x0102, 'First two bytes should form 0x0102');
    assert.strictEqual(rawBuf.read, 2, 'Read pointer after getInt16 should be 2');

    // now getInt24 should fail – only two bytes remain
    assert.throws(() => rawBuf.getInt24(), Error,
      'getInt24 after a partial read with insufficient remaining bytes must throw an Error');
  });

  it('DataBuffer.getInt24 – negative read offset', function () {
    const raw = String.fromCharCode(0x01, 0x02, 0x03);
    const rawBuf = forge.util.createBuffer(raw);
    rawBuf.read = -1; // corrupt read pointer

    assert.throws(() => rawBuf.getInt24(), Error,
      'Negative read offset should cause an Error');
  });

  it('DataBuffer.getInt24 – non‑integer read offset', function () {
    const raw = String.fromCharCode(0x01, 0x02, 0x03);
    const rawBuf = forge.util.createBuffer(raw);
    rawBuf.read = 1.5; // non‑integer offset

    assert.throws(() => rawBuf.getInt24(), Error,
      'Non‑integer read offset should cause an Error');
  });

  it('DataBuffer.getInt24 – read offset beyond buffer length', function () {
    const raw = String.fromCharCode(0x01, 0x02, 0x03);
    const rawBuf = forge.util.createBuffer(raw);
    rawBuf.read = 3; // points just past the last byte

    assert.throws(() => rawBuf.getInt24(), Error,
      'Read offset equal to buffer length should cause an Error');
  });

  it('DataBuffer.getInt24 – internal data null', function () {
    const raw = String.fromCharCode(0x01, 0x02, 0x03);
    const rawBuf = forge.util.createBuffer(raw);
    rawBuf.data = null; // corrupt the DataView

    assert.throws(() => rawBuf.getInt24(), TypeError,
      'Corrupting internal data should result in TypeError');
  });
});
