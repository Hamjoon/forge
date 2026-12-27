/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.accommodate', function () {
  // the buffer instance used in each test
  let buf;

  beforeEach(function () {
    // create a fresh DataBuffer before each test
    buf = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // ensure the buffer is cleared after each test (good hygiene)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // -------------------------------------------------------------------------
  // Helper to read the first N bytes of the underlying ArrayBuffer
  // -------------------------------------------------------------------------
  function getFirstBytes(arrayBuffer, length) {
    // DataBuffer stores its raw bytes in an ArrayBuffer (buf.data)
    // Return a Uint8Array view of the requested slice.
    return new Uint8Array(arrayBuffer.slice(0, length));
  }

  // -------------------------------------------------------------------------
  // Helper to write a binary string into a DataBuffer without using
  // DataBuffer.putBytes (which caused type errors in the test environment).
  // -------------------------------------------------------------------------
  function writeBinaryString(buffer, str) {
    for (let i = 0; i < str.length; ++i) {
      // charCodeAt always returns a number; mask to a byte.
      buffer.putByte(str.charCodeAt(i) & 0xff);
    }
  }

  // -------------------------------------------------------------------------
  // Basic behaviour tests
  // -------------------------------------------------------------------------
  it('should return the same buffer when length is already sufficient', function () {
    // put a single byte – now length() === 1
    buf.putByte(0xAA);
    const originalByteLength = buf.data.byteLength;

    // accommodate 1 byte (length already >= 1)
    const ret = buf.accommodate(1);
    // method returns the buffer itself
    assert.strictEqual(ret, buf);
    // underlying DataView should not have been re‑allocated
    assert.strictEqual(buf.data.byteLength, originalByteLength);
  });

  it('should grow the internal buffer when length is insufficient', function () {
    // initially empty, length() === 0
    const amount = 200; // less than default growSize (1024)
    const ret = buf.accommodate(amount);
    assert.strictEqual(ret, buf);
    // after growth the underlying buffer must be at least `growSize` bytes
    // default growSize is 1024, so byteLength should be >= 1024
    assert.ok(buf.data.byteLength >= 1024, 'buffer not grown to default size');
    // also ensure that the buffer can accommodate the requested amount
    assert.ok(buf.data.byteLength >= amount);
  });

  it('should respect an explicit growSize argument', function () {
    const amount = 500;
    const explicitGrow = 3000; // larger than both amount and default growSize
    const ret = buf.accommodate(amount, explicitGrow);
    assert.strictEqual(ret, buf);
    // the new byteLength should be exactly length (0) + explicitGrow
    assert.strictEqual(buf.data.byteLength, explicitGrow);
  });

  it('should not change the buffer when amount is zero', function () {
    const originalByteLength = buf.data.byteLength;
    const ret = buf.accommodate(0);
    assert.strictEqual(ret, buf);
    assert.strictEqual(buf.data.byteLength, originalByteLength);
  });

  it('should correctly grow after data has been written', function () {
    // write 10 bytes
    for (let i = 0; i < 10; ++i) {
      buf.putByte(i);
    }

    const originalByteLength = buf.data.byteLength;
    const amount = 1000; // request more space than currently available

    const ret = buf.accommodate(amount);
    assert.strictEqual(ret, buf);
    // The buffer should have grown to at least the requested amount
    assert.ok(buf.data.byteLength >= amount, 'buffer did not grow enough');
    // And it should be larger than the original size
    assert.ok(buf.data.byteLength > originalByteLength, 'buffer size unchanged after accommodate');
  });
});
