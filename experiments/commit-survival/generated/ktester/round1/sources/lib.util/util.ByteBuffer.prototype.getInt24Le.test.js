const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt24Le', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // nothing to do here; the forge module is already loaded
  });

  // Runs before each test case
  beforeEach(function () {
    // create a fresh ByteBuffer for every test
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test case
  afterEach(function () {
    // clear reference for GC
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // nothing special needed
  });

  it('should read a 24‑bit little‑endian integer written with putInt24Le', function () {
    // 0x112233 -> bytes [0x33, 0x22, 0x11] in little‑endian order
    buf.putInt24Le(0x112233);
    const val = buf.getInt24Le();
    assert.strictEqual(val, 0x112233);
    // after reading, the read pointer should have advanced by 3 bytes
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly read the maximum 24‑bit value (0xFFFFFF)', function () {
    buf.putInt24Le(0xFFFFFF);
    const val = buf.getInt24Le();
    assert.strictEqual(val, 0xFFFFFF);
  });

  it('should read from a buffer created from a raw binary string', function () {
    // binary string with bytes 0x01 0x02 0x03
    const raw = String.fromCharCode(0x01, 0x02, 0x03);
    const rawBuf = node_forge.util.createBuffer(raw, 'raw');
    const val = rawBuf.getInt24Le();
    // little‑endian: 0x01 (LSB), 0x02, 0x03 (MSB) => 0x030201
    assert.strictEqual(val, 0x030201);
  });

  it('should advance the read pointer after each call', function () {
    // Write two consecutive 24‑bit values
    buf.putInt24Le(0x0A0B0C); // bytes: 0C 0B 0A
    buf.putInt24Le(0x112233); // bytes: 33 22 11
    const first = buf.getInt24Le();
    const second = buf.getInt24Le();
    assert.strictEqual(first, 0x0A0B0C);
    assert.strictEqual(second, 0x112233);
    // Buffer should now be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should return 0 when reading from an empty buffer', function () {
    // No data written; getInt24Le will read undefined chars => NaN -> 0 when bitwise ops
    // In practice, charCodeAt returns NaN which becomes 0 in bitwise context
    const val = buf.getInt24Le();
    assert.strictEqual(val, 0);
  });

  it('should truncate values larger than 24 bits when writing', function () {
    // 0x12345678 -> lower 24 bits are 0x345678
    buf.putInt24Le(0x12345678);
    const val = buf.getInt24Le();
    assert.strictEqual(val, 0x345678, 'value should be truncated to lower 24 bits');
  });
});
