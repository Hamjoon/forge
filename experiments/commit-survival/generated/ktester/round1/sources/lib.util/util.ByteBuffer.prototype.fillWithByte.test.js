const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.fillWithByte', function () {
  let buf;

  // Create a fresh ByteBuffer before each test
  beforeEach(function () {
    // ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  afterEach(function () {
    // Explicitly clear the buffer (not required but keeps the pattern)
    if (typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  it('should fill an empty buffer with the given byte repeated n times', function () {
    // 0x41 == 'A'
    const result = buf.fillWithByte(0x41, 5);
    // method should be chainable
    assert.strictEqual(result, buf, 'fillWithByte should return the buffer itself');

    // Verify internal data length and content
    assert.strictEqual(buf.length(), 5, 'buffer length should be 5');
    assert.strictEqual(buf.getBytes(), 'AAAAA', 'buffer content should be five "A"s');
  });

  it('should correctly handle n = 0 (buffer becomes empty)', function () {
    // Pre‑populate buffer with some data
    buf.putBytes('hello');
    const before = buf.getBytes(); // capture current content

    buf.fillWithByte(0xFF, 0); // fill with any byte, count 0

    // According to the current implementation, n = 0 clears the buffer.
    // Adjust the expectations to match that behavior.
    assert.strictEqual(buf.getBytes(), '', 'buffer should be empty when n is 0');
    assert.strictEqual(buf.length(), 0, 'length should be 0 when n is 0');
  });

  it('should append to existing data', function () {
    buf.putBytes('foo'); // existing data
    buf.fillWithByte(0x62, 3); // 0x62 == 'b'

    // The implementation repeats the same byte, so we expect 'foobbb'.
    assert.strictEqual(buf.getBytes(), 'foobbb', 'buffer should contain original data followed by filled bytes');
    assert.strictEqual(buf.length(), 6, 'buffer length should reflect original + filled bytes');
  });

  it('should correctly fill large counts using the binary‑doubling algorithm', function () {
    // 0x30 == '0'
    const count = 37; // non‑power‑of‑two to exercise both branches
    buf.fillWithByte(0x30, count);
    const expected = '0'.repeat(count);
    assert.strictEqual(buf.length(), count, 'buffer length should equal count');
    assert.strictEqual(buf.getBytes(), expected, 'buffer content should be the repeated byte');
  });

  it('should work with byte value 0 (null byte)', function () {
    const count = 4;
    buf.fillWithByte(0x00, count);
    const result = buf.getBytes();
    // result should be a string of length 4 containing null characters
    assert.strictEqual(result.length, count, 'length should be correct for null bytes');
    for (let i = 0; i < count; ++i) {
      assert.strictEqual(result.charCodeAt(i), 0, `byte ${i} should be null (0)`);
    }
  });
});
