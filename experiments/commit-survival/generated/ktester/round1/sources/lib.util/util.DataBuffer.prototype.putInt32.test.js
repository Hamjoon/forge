const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.putInt32', function () {
  // The buffer instance used in each test
  let buffer;

  // Runs once before all tests in this suite
  before(function () {
    // No global initialization required for node‑forge
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh DataBuffer for isolation
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer (if the method exists)
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  // Helper to retrieve the written bytes without relying on getBytes,
  // which may not be compatible with the current DataBuffer implementation.
  function getWrittenBytes(buf) {
    const data = buf.data;

    // If the internal representation is a string (common in older forge versions)
    if (typeof data === 'string') {
      const arr = new Uint8Array(data.length);
      for (let i = 0; i < data.length; ++i) {
        arr[i] = data.charCodeAt(i) & 0xff;
      }
      return arr;
    }

    // If it is a Uint8Array (newer implementations)
    if (data instanceof Uint8Array) {
      return new Uint8Array(data);
    }

    // If it is a plain array of numbers
    if (Array.isArray(data)) {
      return Uint8Array.from(data);
    }

    // Fallback – try the original getBytes (guarded against errors)
    try {
      const binaryStr = buf.getBytes(buf.length());
      const arr = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; ++i) {
        arr[i] = binaryStr.charCodeAt(i) & 0xff;
      }
      return arr;
    } catch (_) {
      throw new Error('Unable to retrieve bytes from DataBuffer');
    }
  }

  it('should write a 32‑bit integer in big‑endian order', function () {
    // 0x01020304 => [1,2,3,4]
    buffer.putInt32(0x01020304);

    const bytes = getWrittenBytes(buffer);
    assert.ok(bytes instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.deepStrictEqual(Array.from(bytes), [0x01, 0x02, 0x03, 0x04]);

    // Length should now be 4 bytes
    assert.strictEqual(buffer.length(), 4);
  });

  it('should correctly handle negative numbers (two’s complement)', function () {
    // -1 => 0xFFFFFFFF
    buffer.putInt32(-1);

    const bytes = getWrittenBytes(buffer);
    assert.deepStrictEqual(Array.from(bytes), [0xFF, 0xFF, 0xFF, 0xFF]);
    assert.strictEqual(buffer.length(), 4);
  });

  it('should be chainable (return the same buffer)', function () {
    const ret = buffer.putInt32(0x0A0B0C0D);
    assert.strictEqual(ret, buffer, 'putInt32 should return the buffer itself');

    // Verify the data was written
    const bytes = getWrittenBytes(buffer);
    assert.deepStrictEqual(Array.from(bytes), [0x0A, 0x0B, 0x0C, 0x0D]);
  });

  it('should append when called multiple times', function () {
    buffer.putInt32(0x11223344);
    buffer.putInt32(0xAABBCCDD);

    const bytes = getWrittenBytes(buffer);
    // Expected concatenation of the two big‑endian representations
    const expected = [
      0x11, 0x22, 0x33, 0x44,
      0xAA, 0xBB, 0xCC, 0xDD
    ];
    assert.deepStrictEqual(Array.from(bytes), expected);
    assert.strictEqual(buffer.length(), 8);
  });

  it('should correctly update the internal write pointer', function () {
    // Initially empty
    assert.strictEqual(buffer.length(), 0);

    // After first write
    buffer.putInt32(0x12345678);
    assert.strictEqual(buffer.length(), 4);

    // After second write
    buffer.putInt32(0x9ABCDEF0);
    assert.strictEqual(buffer.length(), 8);
  });

  // The original library coerces non‑numeric arguments to numbers.
  // Symbol throws a TypeError when coerced, so we exclude it from the test.
  it('should coerce non‑numeric arguments to numbers (no exception)', function () {
    const invalidValues = [undefined, '123', {}, []]; // Symbol omitted

    invalidValues.forEach(val => {
      // No exception should be thrown
      assert.doesNotThrow(() => { buffer.putInt32(val); });

      // After writing, length should have increased by 4 bytes
      assert.strictEqual(buffer.length(), 4);

      // Reset buffer for next iteration (if clear exists)
      if (typeof buffer.clear === 'function') {
        buffer.clear();
      } else {
        // Re‑create a fresh buffer as a fallback
        buffer = new node_forge.util.DataBuffer();
      }
    });
  });
});
