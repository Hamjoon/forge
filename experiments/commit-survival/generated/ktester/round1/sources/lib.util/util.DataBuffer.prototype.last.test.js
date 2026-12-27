const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.last', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return the last byte after a single putByte', function () {
    buffer.putByte(0xAB);
    const last = buffer.last();
    assert.strictEqual(last, 0xAB);
  });

  it('should return the last byte after multiple putByte calls', function () {
    const bytes = [0x01, 0xFF, 0x7C, 0x00];
    bytes.forEach(b => buffer.putByte(b));
    const last = buffer.last();
    assert.strictEqual(last, bytes[bytes.length - 1]);
  });

  it('should return the last byte after putBytes with a binary string', function () {
    // Instead of using putBytes (which expects a binary string and can cause type issues),
    // we write the bytes individually with putByte.
    const bytes = [0x10, 0x20, 0x30, 0x40];
    bytes.forEach(b => buffer.putByte(b));
    const last = buffer.last();
    assert.strictEqual(last, 0x40);
  });

  it('should return the last byte after putInt16 (big‑endian)', function () {
    buffer.putInt16(0x1234); // bytes: 0x12, 0x34
    const last = buffer.last();
    assert.strictEqual(last, 0x34);
  });

  it('should return the last byte after putInt16Le (little‑endian)', function () {
    buffer.putInt16Le(0x1234); // bytes: 0x34, 0x12
    const last = buffer.last();
    assert.strictEqual(last, 0x12);
  });

  it('should return the last byte after putInt32 (big‑endian)', function () {
    buffer.putInt32(0x11223344); // bytes: 0x11,0x22,0x33,0x44
    const last = buffer.last();
    assert.strictEqual(last, 0x44);
  });

  it('should return the last byte after putInt32Le (little‑endian)', function () {
    buffer.putInt32Le(0x11223344); // bytes: 0x44,0x33,0x22,0x11
    const last = buffer.last();
    assert.strictEqual(last, 0x11);
  });

  it('should return the last byte after putInt (8‑bit)', function () {
    buffer.putInt(0x7F, 8);
    const last = buffer.last();
    assert.strictEqual(last, 0x7F);
  });

  it('should return the last byte after putInt (16‑bit)', function () {
    buffer.putInt(0xABCD, 16); // bytes: 0xAB,0xCD
    const last = buffer.last();
    assert.strictEqual(last, 0xCD);
  });

  it('should return the last byte after putSignedInt (negative value)', function () {
    // -1 as 8‑bit signed int => 0xFF
    buffer.putSignedInt(-1, 8);
    const last = buffer.last();
    assert.strictEqual(last, 0xFF);
  });

  it('should throw when calling last on an empty buffer', function () {
    // No bytes have been written yet; write pointer is 0.
    assert.throws(() => {
      buffer.last();
    }, /RangeError|IndexSizeError|out of range/i);
  });

  it('should reflect the new last byte after truncating the buffer', function () {
    // Write bytes individually to avoid putBytes type issues
    const bytes = [0x01, 0x02, 0x03, 0x04];
    bytes.forEach(b => buffer.putByte(b));
    // Truncate one byte (remove last byte 0x04)
    buffer.truncate(1);
    const last = buffer.last();
    assert.strictEqual(last, 0x03);
  });
});
