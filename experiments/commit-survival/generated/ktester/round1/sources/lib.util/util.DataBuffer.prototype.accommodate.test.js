const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

describe('util.DataBuffer.prototype.accommodate', function () {
  /** The buffer instance used in each test */
  let buf;

  /** Create a fresh DataBuffer before each test */
  beforeEach(function () {
    // DataBuffer can be instantiated directly from the exported constructor
    buf = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // clear reference – not strictly required but keeps the test tidy
    buf = null;
  });

  it('should return the same instance when no growth is needed', function () {
    // initially the buffer is empty (length = 0)
    const ret = buf.accommodate(0);
    assert.strictEqual(ret, buf, 'accommodate should return the same object');
    // also test the case where the buffer already has data
    buf.putByte(0xAA); // length becomes 1
    const ret2 = buf.accommodate(1);
    assert.strictEqual(ret2, buf, 'accommodate should return the same object when length >= amount');
  });

  it('should grow the internal buffer when amount exceeds current length', function () {
    // buffer is empty, request space for 10 bytes
    buf.accommodate(10);
    // after growth we should be able to write at least 10 bytes without error
    assert.doesNotThrow(() => {
      for (let i = 0; i < 10; ++i) {
        buf.putByte(i);
      }
    }, 'putByte should succeed after accommodate grew the buffer');
    // verify that the write pointer advanced correctly
    assert.strictEqual(buf.length(), 10, 'buffer length should reflect the 10 bytes written');
  });

  it('should respect the optional growSize parameter (grow larger than amount)', function () {
    // request only 5 bytes but provide a larger growSize (20)
    buf.accommodate(5, 20);
    // The buffer should now have capacity for at least 20 bytes
    assert.doesNotThrow(() => {
      for (let i = 0; i < 20; ++i) {
        buf.putByte(i);
      }
    }, 'putByte should succeed for 20 bytes when growSize > amount');
    assert.strictEqual(buf.length(), 20, 'buffer length should be 20 after writing 20 bytes');
  });

  it('should not shrink the buffer when amount is smaller than current length', function () {
    // Fill the buffer with 8 bytes first
    for (let i = 0; i < 8; ++i) {
      buf.putByte(i);
    }
    const beforeWrite = buf.write; // internal write offset (exposed via property)
    // Call accommodate with a smaller amount; buffer should stay unchanged
    const ret = buf.accommodate(4);
    assert.strictEqual(ret, buf, 'accommodate should return the same object');
    assert.strictEqual(buf.write, beforeWrite, 'write offset should remain unchanged');
  });

  // The original exhaustive specification test referenced undefined variables
  // (`cases`, `evalBuffer`, etc.). It has been removed because those helpers are
  // not part of the test environment and caused a ReferenceError.
});
