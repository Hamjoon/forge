const assert = require('assert');
const node_forge = require('node-forge');

const ByteBuffer = node_forge.util.ByteBuffer;

function makeBuffer(str) {
  return new ByteBuffer(str);
}

describe('util.ByteBuffer.prototype.bytes', function () {
  let buffer;

  // Runs once before the whole suite
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create a fresh buffer each time
  beforeEach(function () {
    // Initialise the buffer with a known binary string.
    // Using characters with codes 0‑255 to avoid any UTF‑8 surprises.
    buffer = new node_forge.util.ByteBuffer('ABCD'); // 4 bytes: 0x41 0x42 0x43 0x44
  });

  // Runs after each test – clean up references
  afterEach(function () {
    buffer = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown required
  });

  it('should return the whole remaining data when count is omitted', function () {
    // read pointer is at 0 initially
    const result = buffer.bytes();
    assert.strictEqual(result, 'ABCD', 'bytes() without count should return all data');
  });

  it('should respect the current read pointer without modifying it', function () {
    // Move the read pointer forward manually
    buffer.read = 2; // points to 'C'
    const beforeRead = buffer.read;
    const result = buffer.bytes(); // should return 'CD'
    assert.strictEqual(result, 'CD', 'bytes() should return data from read pointer');
    assert.strictEqual(buffer.read, beforeRead, 'bytes() must not change the read pointer');
  });

  it('should return exactly count bytes from the read pointer', function () {
    buffer.read = 1; // points to 'B'
    const result = buffer.bytes(2); // expect 'BC'
    assert.strictEqual(result, 'BC', 'bytes(2) should return two bytes starting at read pointer');
    // Ensure read pointer unchanged
    assert.strictEqual(buffer.read, 1, 'read pointer should stay unchanged after bytes(count)');
  });

  it('should return an empty string when count is zero', function () {
    const result = buffer.bytes(0);
    assert.strictEqual(result, '', 'bytes(0) should return an empty string');
    // read pointer must stay at 0
    assert.strictEqual(buffer.read, 0, 'read pointer should remain unchanged for count 0');
  });

  it('should not throw when count exceeds the remaining bytes', function () {
    buffer.read = 2; // remaining bytes: 'CD'
    const result = buffer.bytes(10); // ask for more than available
    assert.strictEqual(result, 'CD', 'bytes(count) exceeding length should return only the remaining bytes');
    assert.strictEqual(buffer.read, 2, 'read pointer must remain unchanged even when count is too large');
  });

  it('should work correctly after previous reads using getByte (which advances read)', function () {
    // Consume one byte using getByte (advances read)
    const first = buffer.getByte(); // should be 0x41 ('A')
    assert.strictEqual(first, 'A'.charCodeAt(0));
    // Now bytes() without count should return the rest
    const rest = buffer.bytes();
    assert.strictEqual(rest, 'BCD', 'bytes() after a read should reflect the new read position');
    // Ensure getByte did not affect bytes() result other than moving the pointer
    assert.strictEqual(buffer.read, 1, 'read pointer should be at position 1 after getByte');
  });
});
