const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt16', function () {
  // No special global setup needed
  before(function () {});

  // Reset state before each test
  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should read a big‑endian int16 correctly and advance the read pointer', function () {
    // Create a buffer with three bytes: 0x01, 0x02, 0xFF
    const buf = new node_forge.util.DataBuffer(new Uint8Array([0x01, 0x02, 0xFF]));
    // First read: should return 0x0102 (258) – same for signed and unsigned here
    const val = buf.getInt16();
    assert.strictEqual(val, 0x0102);
    // The read pointer should now be at offset 2
    // The next byte should be 0xFF, which getByte returns as a signed int8 (-1)
    const nextByte = buf.getByte();
    assert.strictEqual(nextByte, -1);
    // Buffer should now be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly interpret values that span the sign bit (signed int16)', function () {
    // 0xFF, 0xFE => signed int16 = -2
    const buf = new node_forge.util.DataBuffer(new Uint8Array([0xFF, 0xFE]));
    const val = buf.getInt16();
    assert.strictEqual(val, -2);
    // After reading, buffer should be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should work after writing with putInt16', function () {
    const buf = new node_forge.util.DataBuffer();
    // Write 0xABCD in big‑endian order
    buf.putInt16(0xABCD);
    // Verify length is 2
    assert.strictEqual(buf.length(), 2);
    // Read it back – signed interpretation yields -21555
    const read = buf.getInt16();
    assert.strictEqual(read, -21555);
    // Buffer should be empty again
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should not affect previously written data when reading multiple values', function () {
    // Buffer: 0x00 0x01 0x02 0x03
    const buf = new node_forge.util.DataBuffer(new Uint8Array([0x00, 0x01, 0x02, 0x03]));
    // First int16: 0x0001 => 1
    const first = buf.getInt16();
    assert.strictEqual(first, 0x0001);
    // Second int16: 0x0203 => 515
    const second = buf.getInt16();
    assert.strictEqual(second, 0x0203);
    // Buffer should now be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should throw RangeError when reading from an empty or undersized buffer', function () {
    // Test case table (mirrors the provided JSON description)
    const cases = [
      {
        // No input bytes – a brand‑new empty DataBuffer
        createBuffer: () => new node_forge.util.DataBuffer(),
        description: 'empty DataBuffer'
      },
      {
        // Only one byte present – insufficient for a uint16
        createBuffer: () => new node_forge.util.DataBuffer(new Uint8Array([0x7F])),
        description: 'buffer with a single byte'
      }
    ];

    cases.forEach(({createBuffer, description}) => {
      const buf = createBuffer();
      assert.throws(
        () => buf.getInt16(),
        RangeError,
        `Expected RangeError when ${description}`
      );
    });
  });
});
