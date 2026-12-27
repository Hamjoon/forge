const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup needed
  });

  // Runs before each test – create a fresh DataBuffer instance
  beforeEach(function () {
    buf = new node_forge.util.DataBuffer();
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown needed
  });

  it('should read an 8‑bit integer and advance the read pointer', function () {
    // 0xAB = 171
    buf.putByte(0xAB);
    const val = buf.getInt(8);
    // getInt(8) returns a signed byte; mask to get the unsigned value
    assert.strictEqual(val & 0xFF, 0xAB);
    assert.strictEqual(buf.read, 1, 'read pointer should advance by 1 byte');
  });

  it('should read a 16‑bit integer (big‑endian) and advance the read pointer', function () {
    // Bytes: 0x01 0x02 => 0x0102 = 258
    buf.putByte(0x01).putByte(0x02);
    const val = buf.getInt(16);
    assert.strictEqual(val, 0x0102);
    assert.strictEqual(buf.read, 2, 'read pointer should advance by 2 bytes');
  });

  it('should read a 24‑bit integer (big‑endian) and advance the read pointer', function () {
    // Bytes: 0x01 0x02 0x03 => 0x010203 = 66051
    buf.putByte(0x01).putByte(0x02).putByte(0x03);
    const val = buf.getInt(24);
    assert.strictEqual(val, 0x010203);
    assert.strictEqual(buf.read, 3, 'read pointer should advance by 3 bytes');
  });

  it('should read a 32‑bit integer (big‑endian) and advance the read pointer', function () {
    // Bytes: 0x01 0x02 0x03 0x04 => 0x01020304 = 16909060
    buf.putByte(0x01).putByte(0x02).putByte(0x03).putByte(0x04);
    const val = buf.getInt(32);
    assert.strictEqual(val, 0x01020304);
    assert.strictEqual(buf.read, 4, 'read pointer should advance by 4 bytes');
  });

  it('should correctly chain multiple reads', function () {
    // Buffer: 0xAA 0xBB 0xCC 0xDD 0xEE
    buf.putByte(0xAA).putByte(0xBB).putByte(0xCC).putByte(0xDD).putByte(0xEE);

    // First read 8‑bit (signed, mask to unsigned)
    const v8 = buf.getInt(8);
    assert.strictEqual(v8 & 0xFF, 0xAA);
    assert.strictEqual(buf.read, 1);

    // Then read 16‑bit (should read BB CC)
    const v16 = buf.getInt(16);
    assert.strictEqual(v16, 0xBBCC);
    assert.strictEqual(buf.read, 3);

    // Then read 8‑bit (should read DD, mask to unsigned)
    const v8b = buf.getInt(8);
    assert.strictEqual(v8b & 0xFF, 0xDD);
    assert.strictEqual(buf.read, 4);
  });

  it('should throw an error for unsupported bit lengths', function () {
    buf.putByte(0x00);
    assert.throws(() => {
      buf.getInt(7);
    }, /Only 8, 16, 24, or 32 bits supported/);
    assert.throws(() => {
      buf.getInt(0);
    }, /Only 8, 16, 24, or 32 bits supported/);
    assert.throws(() => {
      buf.getInt(33);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should throw Error when bit size is a non‑numeric string', function () {
    buf.putByte(0x00);
    assert.throws(() => {
      // @ts-ignore – deliberately passing wrong type
      buf.getInt('16');
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should throw an error when buffer lacks enough bytes for a 16‑bit read', function () {
    // Only one byte present, but we request 16 bits (2 bytes)
    buf.putByte(0xAA);
    assert.throws(() => {
      buf.getInt(16);
    }, /not enough bytes|buffer underflow|insufficient/i);
  });

  it('should throw an error when reading from an empty buffer after consumption', function () {
    buf.putByte(0x7A);
    // First read succeeds
    const first = buf.getInt(8);
    assert.strictEqual(first & 0xFF, 0x7A);
    assert.strictEqual(buf.read, 1);
    // Second read should fail
    assert.throws(() => {
      buf.getInt(8);
    }, /not enough bytes|buffer underflow|insufficient/i);
  });
});
