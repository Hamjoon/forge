const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putByte', function () {
  let buffer;

  before(function () {
    // No global setup needed for node-forge.
  });

  beforeEach(function () {
    // Create a fresh DataBuffer for every test.
    buffer = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // Ensure the buffer is cleared so that no lingering state affects other tests.
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  it('should return the same buffer instance (chainable)', function () {
    const ret = buffer.putByte(0xAA);
    assert.strictEqual(ret, buffer, 'putByte should return the buffer itself');
  });

  it('should correctly store a single byte and update length', function () {
    const byteVal = 0xAB; // 171 decimal
    buffer.putByte(byteVal);
    assert.strictEqual(buffer.length(), 1, 'buffer length should be 1 after one byte');
    const read = buffer.getByte();
    // getByte returns a signed byte; mask to compare as unsigned.
    assert.strictEqual(read & 0xFF, byteVal, 'retrieved byte should match the stored value');
    // After reading, length should be 0 because the read pointer moved.
    assert.strictEqual(buffer.length(), 0, 'buffer length should be 0 after reading the byte');
  });

  it('should correctly represent stored bytes as hex', function () {
    buffer.putByte(0x0F).putByte(0xA0);
    // toHex may include trailing zeros; we only care about the prefix that represents the data we added.
    const hex = buffer.toHex();
    assert.ok(hex.startsWith('0fa0'), 'hex representation should start with the stored bytes');
  });

  it('should allow chaining multiple putByte calls', function () {
    const values = [0x01, 0x02, 0xFF];
    values.forEach(v => buffer.putByte(v));
    assert.strictEqual(buffer.length(), values.length, 'buffer length should match number of bytes added');
    // Verify each byte via getByte sequentially.
    values.forEach(expected => {
      const actual = buffer.getByte();
      // getByte returns signed; mask to unsigned for comparison.
      assert.strictEqual(actual & 0xFF, expected, `expected byte ${expected} but got ${actual}`);
    });
    // After reading all bytes, buffer should be empty.
    assert.strictEqual(buffer.isEmpty(), true, 'buffer should be empty after reading all bytes');
  });

  it('should handle the edge values 0 and 255 correctly', function () {
    buffer.putByte(0).putByte(255);
    const first = buffer.getByte();   // signed 0
    const second = buffer.getByte();  // signed -1
    assert.strictEqual(first & 0xFF, 0, 'first byte should be 0');
    assert.strictEqual(second & 0xFF, 255, 'second byte should be 255');
  });

  it('should increment the write pointer and grow when needed', function () {
    // Start with a 2‑byte backing buffer but set writeOffset to 0 so it can grow.
    const initialBacking = new Uint8Array(2);
    const buf = new node_forge.util.DataBuffer(initialBacking, { writeOffset: 0 });
    // Verify initial state.
    assert.strictEqual(buf.write, 0, 'initial write pointer should be 0');
    // Put three bytes; this forces the buffer to grow beyond the original 2 bytes.
    buf.putByte(1).putByte(2).putByte(3);
    // After three puts, write pointer must be 3.
    assert.strictEqual(buf.write, 3, 'write pointer should be 3 after three puts');
    // Verify stored bytes.
    assert.strictEqual(buf.getByte(), 1);
    assert.strictEqual(buf.getByte(), 2);
    assert.strictEqual(buf.getByte(), 3);
  });

  it('should correctly update write pointer for a single byte (basic case)', function () {
    buffer.putByte(65); // ASCII 'A'
    // The write offset starts at 0 and should be 1 after one byte.
    assert.strictEqual(buffer.write, 1, 'write pointer should be 1 after putting one byte');
    // getByte should return the same value.
    const val = buffer.getByte();
    assert.strictEqual(val, 65, 'getByte should return the stored value 65');
  });

  it('should coerce out‑of‑range values by masking to a byte', function () {
    const buf1 = new node_forge.util.DataBuffer();
    buf1.putByte(256); // 256 -> 0 after masking
    assert.strictEqual(buf1.getByte() & 0xFF, 0, '256 should be masked to 0');

    const buf2 = new node_forge.util.DataBuffer();
    buf2.putByte(-1); // -1 -> 255 after masking (signed byte -1)
    assert.strictEqual(buf2.getByte() & 0xFF, 255, '-1 should be masked to 255');
  });

  it('should coerce non‑integer numbers and null to a valid byte', function () {
    // Floating‑point number: fractional part should be discarded.
    const bufFloat = new node_forge.util.DataBuffer();
    bufFloat.putByte(12.7);
    assert.strictEqual(bufFloat.getByte() & 0xFF, 12, '12.7 should be stored as 12');

    // null coerces to 0.
    const bufNull = new node_forge.util.DataBuffer();
    bufNull.putByte(null);
    assert.strictEqual(bufNull.getByte() & 0xFF, 0, 'null should be stored as 0');
  });
});
