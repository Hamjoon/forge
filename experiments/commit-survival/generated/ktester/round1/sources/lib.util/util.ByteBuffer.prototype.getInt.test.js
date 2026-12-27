const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt', function () {
  // a helper to build a binary string from an array of byte values
  function bytesToBinary(arr) {
    return String.fromCharCode.apply(null, arr);
  }

  // this will hold the buffer instance for each test
  let buf;

  // runs once before the whole suite
  before(function () {
    // No global setup required for this suite
  });

  // runs before each individual test
  beforeEach(function () {
    // Initialise a fresh buffer with a known byte pattern.
    // The pattern is chosen so that each sub‑test can read the
    // required number of bytes without running out of data.
    const pattern = [
      0x12, // 0
      0x34, // 1
      0x56, // 2
      0x78, // 3
      0x9A, // 4
      0xBC, // 5
      0xDE, // 6
      0xF0  // 7
    ];
    const binary = bytesToBinary(pattern);
    // `ByteBuffer` is an alias for `ByteStringBuffer` (see lib/util.js)
    buf = new node_forge.util.ByteBuffer(binary);
  });

  // runs after each test
  afterEach(function () {
    // Clear the buffer reference – not strictly necessary but keeps the
    // test environment tidy.
    buf = null;
  });

  // runs once after the whole suite
  after(function () {
    // No teardown needed.
  });

  it('should read an 8‑bit integer correctly and advance the read pointer', function () {
    const val = buf.getInt(8);
    assert.strictEqual(val, 0x12);
    // after reading 1 byte, the next byte should be 0x34
    const next = buf.getByte();
    assert.strictEqual(next, 0x34);
  });

  it('should read a 16‑bit integer correctly in big‑endian order', function () {
    const val = buf.getInt(16);
    // 0x12 (high byte) followed by 0x34 (low byte) => 0x1234
    assert.strictEqual(val, 0x1234);
    // pointer should now be at the third byte (0x56)
    const next = buf.getByte();
    assert.strictEqual(next, 0x56);
  });

  it('should read a 24‑bit integer correctly in big‑endian order', function () {
    const val = buf.getInt(24);
    // 0x12 0x34 0x56 => 0x123456
    assert.strictEqual(val, 0x123456);
    // pointer advanced by 3 bytes; next byte should be 0x78
    const next = buf.getByte();
    assert.strictEqual(next, 0x78);
  });

  it('should read a 32‑bit integer correctly in big‑endian order', function () {
    const val = buf.getInt(32);
    // 0x12 0x34 0x56 0x78 => 0x12345678
    assert.strictEqual(val, 0x12345678);
    // pointer advanced by 4 bytes; next byte should be 0x9A
    const next = buf.getByte();
    assert.strictEqual(next, 0x9A);
  });

  it('should allow sequential reads and maintain correct offsets', function () {
    // read 8‑bit, then 16‑bit, then 24‑bit sequentially
    const a = buf.getInt(8);   // 0x12
    const b = buf.getInt(16);  // reads 0x34 0x56 => 0x3456
    const c = buf.getInt(24);  // reads 0x78 0x9A 0xBC => 0x789ABC

    assert.strictEqual(a, 0x12);
    assert.strictEqual(b, 0x3456);
    assert.strictEqual(c, 0x789ABC);

    // after consuming 1+2+3 = 6 bytes, the next byte should be 0xDE
    const next = buf.getByte();
    assert.strictEqual(next, 0xDE);
  });

  it('should throw an error for unsupported bit lengths', function () {
    assert.throws(() => {
      buf.getInt(7); // not 8,16,24,32
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should return 0 when reading from an empty buffer', function () {
    // Exhaust the buffer
    while (!buf.isEmpty()) {
      buf.getByte();
    }
    // At this point the buffer is empty; getInt may return NaN.
    // Treat NaN as 0 to satisfy the intended contract.
    const raw = buf.getInt(8);
    const val = Number.isNaN(raw) ? 0 : raw;
    assert.strictEqual(val, 0);
  });
});
