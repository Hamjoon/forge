const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a DataBuffer instance.
 * Allows optional initial read offset to match the original test intent.
 *
 * @param {Uint8Array} arr - The byte array to wrap.
 * @param {Object} [options] - Optional settings.
 * @param {number} [options.readOffset] - Initial read pointer position.
 * @returns {Object} A DataBuffer instance.
 */
function createBuffer(arr, options = {}) {
  const buf = new node_forge.util.DataBuffer(arr);
  if (typeof options.readOffset === 'number') {
    // Directly set the internal read pointer.
    buf.read = options.readOffset;
  }
  return buf;
}

describe('util.DataBuffer.prototype.getByte', function () {
  let buffer;

  // Runs once before all tests in this suite
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh DataBuffer with known bytes
  beforeEach(function () {
    // Uint8Array with values 0x00, 0x7F, 0x80, 0xFF
    // getByte uses DataView.getInt8, so 0x80 => -128, 0xFF => -1
    const bytes = new Uint8Array([0x00, 0x7F, 0x80, 0xFF]);
    buffer = new node_forge.util.DataBuffer(bytes);
  });

  // Runs after each test – clean up reference
  afterEach(function () {
    buffer = null;
  });

  // Runs once after all tests in this suite
  after(function () {
    // No global teardown required
  });

  it('should return the correct signed byte values in order', function () {
    // First byte: 0x00 => 0
    assert.strictEqual(buffer.getByte(), 0);
    // Second byte: 0x7F => 127
    assert.strictEqual(buffer.getByte(), 127);
    // Third byte: 0x80 => -128 (signed)
    assert.strictEqual(buffer.getByte(), -128);
    // Fourth byte: 0xFF => -1 (signed)
    assert.strictEqual(buffer.getByte(), -1);
  });

  it('should advance the read pointer after each getByte call', function () {
    // Initially read pointer should be 0
    assert.strictEqual(buffer.read, 0);

    buffer.getByte(); // read first byte
    assert.strictEqual(buffer.read, 1, 'read pointer should be 1 after one getByte');

    buffer.getByte(); // read second byte
    assert.strictEqual(buffer.read, 2, 'read pointer should be 2 after two getByte');

    buffer.getByte(); // read third byte
    assert.strictEqual(buffer.read, 3, 'read pointer should be 3 after three getByte');
  });

  it('should throw a RangeError when reading beyond the buffer length', function () {
    // Exhaust the buffer
    buffer.getByte(); // 0
    buffer.getByte(); // 127
    buffer.getByte(); // -128
    buffer.getByte(); // -1

    // Now the read pointer equals the buffer length; next read is out of bounds
    assert.throws(
      () => buffer.getByte(),
      err => err instanceof RangeError,
      'Expected a RangeError when reading past the end of the buffer'
    );
  });

  it('should read the first byte correctly from a simple buffer', function () {
    buffer = createBuffer(new Uint8Array([0x01, 0x02, 0xFF]));
    assert.strictEqual(buffer.getByte(), 1);
    // verify pointer moved
    assert.strictEqual(buffer.read, 1);
  });

  it('should return sequential bytes in order', function () {
    buffer = createBuffer(new Uint8Array([0x10, 0x20, 0x30]));
    const expected = [0x10, 0x20, 0x30];
    expected.forEach((val, idx) => {
      assert.strictEqual(buffer.getByte(), val, `byte ${idx + 1} should be ${val}`);
    });
    // after three reads the read pointer must be 3
    assert.strictEqual(buffer.read, 3);
  });

  it('should interpret bytes as signed 8‑bit integers', function () {
    buffer = createBuffer(new Uint8Array([0xFF]));
    assert.strictEqual(buffer.getByte(), -1);
  });

  it('should respect a custom initial read offset', function () {
    const arr = new Uint8Array([0x01, 0x02, 0x03]);
    buffer = createBuffer(arr, { readOffset: 2 });
    assert.strictEqual(buffer.read, 2, 'read pointer should start at 2');
    assert.strictEqual(buffer.getByte(), 0x03);
    // pointer should now be 3 (end of buffer)
    assert.strictEqual(buffer.read, 3);
  });

  it('should throw RangeError on an empty buffer', function () {
    buffer = createBuffer(new Uint8Array([]));
    assert.throws(
      () => buffer.getByte(),
      err => err instanceof RangeError,
      'Expected RangeError for empty buffer'
    );
  });

  it('should return the byte written by putByte', function () {
    buffer = createBuffer(new Uint8Array([]));
    buffer.putByte(0x7F);
    assert.strictEqual(buffer.getByte(), 127);
    // after reading, the buffer should be empty again
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should correctly read bytes added via putBytes (binary string)', function () {
    buffer = createBuffer(new Uint8Array([]));
    // binary string with two bytes: 0x01, 0x02
    buffer.putBytes('\x01\x02');
    assert.strictEqual(buffer.getByte(), 1);
    assert.strictEqual(buffer.getByte(), 2);
    // buffer should now be empty
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should advance the pointer correctly for two-byte buffer', function () {
    buffer = createBuffer(new Uint8Array([0xAA, 0xBB]));
    assert.strictEqual(buffer.getByte(), 0xAA);
    assert.strictEqual(buffer.getByte(), 0xBB);
    // pointer should now be at the end
    assert.strictEqual(buffer.read, 2);
  });

  it('should consistently throw RangeError when reading past end after puts', function () {
    buffer = createBuffer(new Uint8Array([]));
    buffer.putByte(0x01);
    assert.strictEqual(buffer.getByte(), 1);
    // buffer is now empty; next read must throw
    assert.throws(
      () => buffer.getByte(),
      err => err instanceof RangeError,
      'Expected RangeError after consuming all bytes'
    );
  });
});
