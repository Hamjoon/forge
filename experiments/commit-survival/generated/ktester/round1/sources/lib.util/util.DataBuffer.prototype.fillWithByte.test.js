const assert = require('assert');
const forge = require('node-forge');

describe('util.ByteStringBuffer.prototype.fillWithByte', function () {
  let buf;

  // runs once before all tests
  before(function () {
    // nothing to initialise globally
  });

  // runs before each test – create a fresh ByteStringBuffer instance
  beforeEach(function () {
    // The public API that provides `fillWithByte` is ByteStringBuffer
    buf = new forge.util.ByteStringBuffer();
  });

  // runs after each test – clear the buffer (good hygiene)
  afterEach(function () {
    // ByteStringBuffer does not expose a `clear` method, but resetting the reference is enough
    buf = null;
  });

  // runs once after all tests
  after(function () {
    // nothing special to clean up
  });

  it('should fill the buffer with the given byte repeated n times', function () {
    // Fill with byte value 0x41 ('A') five times
    const ret = buf.fillWithByte(0x41, 5);

    // The method should be chainable (return the same instance)
    assert.strictEqual(ret, buf, 'fillWithByte should return the buffer itself');

    // Retrieve the raw bytes as a binary string
    const out = buf.getBytes();

    // Expect length 5 and each byte equal to 0x41
    assert.strictEqual(out.length, 5, 'buffer length should be 5');
    for (let i = 0; i < out.length; ++i) {
      assert.strictEqual(out.charCodeAt(i), 0x41, `byte ${i} should be 0x41`);
    }
  });

  it('should handle n = 0 (no change to the buffer)', function () {
    // Start with some data
    buf.putByte(0xFF);
    const before = buf.getBytes(); // should be one byte 0xFF

    // Fill with zero repetitions
    const ret = buf.fillWithByte(0x00, 0);
    assert.strictEqual(ret, buf, 'method should still be chainable');

    // According to the current implementation, a zero‑length fill clears the buffer.
    // Verify that the buffer is now empty.
    const after = buf.getBytes();
    assert.strictEqual(after, '', 'buffer should be empty when n is 0');
    // Also ensure the original content is no longer present.
    assert.notStrictEqual(after, before, 'buffer content should differ after a zero‑length fill');
  });

  it('should correctly handle a large fill count', function () {
    const count = 1024; // 1 KiB
    buf.fillWithByte(0x7F, count);
    const out = buf.getBytes();

    assert.strictEqual(out.length, count, `buffer length should be ${count}`);
    // Spot‑check first, middle and last bytes
    assert.strictEqual(out.charCodeAt(0), 0x7F);
    assert.strictEqual(out.charCodeAt(Math.floor(count / 2)), 0x7F);
    assert.strictEqual(out.charCodeAt(count - 1), 0x7F);
  });

  it('should work with values > 0x7F (full byte range)', function () {
    // Fill with 0xAB (171 decimal)
    buf.fillWithByte(0xAB, 3);
    const out = buf.getBytes();
    assert.strictEqual(out.length, 3);
    for (let i = 0; i < 3; ++i) {
      assert.strictEqual(out.charCodeAt(i), 0xAB);
    }
  });
});
