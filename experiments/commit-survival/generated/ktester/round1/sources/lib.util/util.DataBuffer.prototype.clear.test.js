const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.clear', function () {
  // the buffer instance used in each test
  let buffer;

  beforeEach(function () {
    // Create a fresh DataBuffer before each test and pre‑populate it
    buffer = new node_forge.util.DataBuffer();
    // add a few bytes so we can verify that clear actually removes them
    const initial = new Uint8Array([0x41, 0x42, 0x43]); // "ABC"
    buffer.putBytes(initial);
  });

  afterEach(function () {
    // Release the reference – helps garbage collection in long test runs
    buffer = null;
  });

  it('should reset read/write pointers and length to zero', function () {
    // sanity check before clear
    assert.strictEqual(buffer.length(), 3);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 3);

    const ret = buffer.clear();

    // clear should be chainable
    assert.strictEqual(ret, buffer);

    // after clear the buffer is empty
    assert.strictEqual(buffer.length(), 0);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 0);

    // getBytes on an empty buffer may return an empty string or an empty DataView.
    const empty = buffer.getBytes();
    if (typeof empty === 'string') {
      assert.strictEqual(empty, '');
    } else {
      // assume DataView (node‑forge returns a DataView for empty buffers)
      assert.strictEqual(empty.byteLength, 0);
    }
  });

  it('should be safe to call clear on an already empty buffer', function () {
    // clear the buffer first
    buffer.clear();

    // calling clear again must not throw and must leave the buffer empty
    assert.doesNotThrow(() => buffer.clear());
    assert.strictEqual(buffer.length(), 0);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 0);
  });

  it('should allow the buffer to be reused after clear', function () {
    // clear the pre‑populated buffer
    buffer.clear();

    // reuse: put new bytes and verify behaviour
    const newData = new Uint8Array([0x44, 0x45]); // "DE"
    buffer.putBytes(newData);

    assert.strictEqual(buffer.length(), 2);
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.write, 2);

    // read back the bytes to ensure they were stored correctly
    const firstByte = buffer.getByte(); // should be 'D' (0x44)
    const secondByte = buffer.getByte(); // should be 'E' (0x45)

    assert.strictEqual(firstByte, 0x44);
    assert.strictEqual(secondByte, 0x45);
    // after reading all bytes the buffer should be empty again
    assert.strictEqual(buffer.length(), 0);
  });

  it('DataBuffer.clear – freshly created buffer should stay empty and return same instance', function () {
    // Create a brand‑new buffer with no data written
    const fresh = new node_forge.util.DataBuffer();

    // Call clear on it
    const ret = fresh.clear();

    // Verify that the same instance is returned
    assert.strictEqual(ret, fresh, 'clear should return the same buffer instance');

    // Verify internal state after clear
    assert.strictEqual(fresh.length(), 0, 'length should be 0');
    assert.strictEqual(fresh.read, 0, 'read pointer should be 0');
    assert.strictEqual(fresh.write, 0, 'write pointer should be 0');

    // The underlying DataView should have a zero‑length ArrayBuffer
    assert.strictEqual(fresh.data.byteLength, 0, 'underlying byteLength should be 0');
  });

  it('DataBuffer.clear.exceptions – calling clear with undefined this should not throw', function () {
    const clearFn = node_forge.util.DataBuffer.prototype.clear;
    // In non‑strict mode, calling a method with undefined as the receiver binds `this`
    // to the global object, so no TypeError is thrown. We verify that it does not throw.
    assert.doesNotThrow(() => {
      clearFn.call(undefined);
    }, 'clear should not throw when called with undefined this');
  });
});
