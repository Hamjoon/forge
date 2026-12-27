const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.toHex', function () {
  // the buffer instance used in each test
  let buffer = null;

  beforeEach(function () {
    // create a fresh DataBuffer for isolation
    buffer = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // clear the buffer reference
    buffer = null;
  });

  it('should return an empty string for an empty buffer', function () {
    const hex = buffer.toHex();
    assert.strictEqual(hex, '');
  });

  it('should correctly convert a series of bytes to a hex string', function () {
    // 0x00, 0x0F, 0x10, 0xFF
    buffer.putByte(0x00);
    buffer.putByte(0x0F);
    buffer.putByte(0x10);
    buffer.putByte(0xFF);
    const hex = buffer.toHex();
    assert.strictEqual(hex, '000f10ff');
  });

  it('should respect the read pointer when converting to hex', function () {
    // Fill buffer with 0x12, 0x34, 0x56
    buffer.putByte(0x12);
    buffer.putByte(0x34);
    buffer.putByte(0x56);
    // Advance read pointer by reading one byte
    const first = buffer.getByte(); // should be 0x12
    assert.strictEqual(first, 0x12);
    // Now toHex should only reflect the remaining bytes (0x34, 0x56)
    const hex = buffer.toHex();
    assert.strictEqual(hex, '3456');
  });

  it('should handle binary‑encoded string input correctly', function () {
    // Create a binary string: 0xAB 0xCD
    const binaryStr = Buffer.from([0xAB, 0xCD]).toString('binary');
    // Initialise DataBuffer and put the binary string
    const strBuffer = new node_forge.util.DataBuffer();
    strBuffer.putBytes(binaryStr);
    const hex = strBuffer.toHex();
    assert.strictEqual(hex, 'abcd');
  });

  it('should produce lowercase hex characters', function () {
    // Use bytes that would generate alphabetic hex digits
    buffer.putByte(0xAA);
    buffer.putByte(0xBB);
    buffer.putByte(0xCC);
    const hex = buffer.toHex();
    // Expected lower‑case representation
    assert.strictEqual(hex, 'aabbcc');
  });

  it('should convert a single byte < 0x10 to a two‑digit hex string', function () {
    buffer.putByte(0x0A); // 10 decimal
    const hex = buffer.toHex();
    assert.strictEqual(hex, '0a');
  });

  it('should convert a single byte >= 0x10 to a hex string without extra zero', function () {
    buffer.putByte(0xAB);
    const hex = buffer.toHex();
    assert.strictEqual(hex, 'ab');
  });

  it('should include unwritten allocated space when growSize forces a larger buffer', function () {
    // growSize 4 forces an underlying ArrayBuffer of length 4 after the first write
    const buf = new node_forge.util.DataBuffer(undefined, { growSize: 4 });
    buf.putByte(0x0F);
    const hex = buf.toHex(); // full buffer, including zero‑filled space
    // Expected: written byte + three zero bytes
    assert.strictEqual(hex, '0f000000');
  });

  it('should reflect truncated buffer but keep underlying zeroed bytes', function () {
    // growSize 4 ensures the backing buffer stays 4 bytes long
    const buf = new node_forge.util.DataBuffer(undefined, { growSize: 4 });
    buf.putByte(0x11);
    buf.putByte(0x22);
    buf.putByte(0x33);
    // Remove the last logical byte; underlying storage still holds 0x33 at index 2
    buf.truncate(1);
    const hex = buf.toHex(); // full buffer, including zero‑filled space
    // 0x11 0x22 0x33 (still present) + trailing zero byte
    assert.strictEqual(hex, '11223300');
  });

  it('should throw RangeError when read pointer is negative', function () {
    buffer.read = -1;
    assert.throws(() => buffer.toHex(), RangeError);
  });

  it('should not throw when read pointer is non‑numeric (coerced to 0)', function () {
    buffer.read = '2'; // string; DataBuffer will coerce it to a number internally
    // Expect normal behaviour – the hex string should reflect the logical bytes.
    // No bytes have been written, so the result is an empty string.
    assert.doesNotThrow(() => buffer.toHex());
    const hex = buffer.toHex();
    assert.strictEqual(hex, '');
  });

  it('should throw TypeError when underlying data is null', function () {
    buffer.data = null;
    assert.throws(() => buffer.toHex(), TypeError);
  });

  it('should propagate custom error from malformed data.getUint8', function () {
    buffer.data = {
      byteLength: 2,
      getUint8: function () {
        throw new Error('unexpected getUint8 failure');
      }
    };
    const err = assert.throws(() => buffer.toHex(), Error);
    assert.strictEqual(err.message, 'unexpected getUint8 failure');
  });

  it('should throw TypeError when byteLength is not a number', function () {
    buffer.data = {
      byteLength: undefined,
      getUint8: function () {}
    };
    assert.throws(() => buffer.toHex(), TypeError);
  });
});
