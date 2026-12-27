const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.compact', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer each time
  beforeEach(function () {
    // Initialise the buffer with a known string
    // Using the ByteBuffer constructor directly (alias of ByteStringBuffer)
    buf = new node_forge.util.ByteBuffer('abcdef');
  });

  // Runs after each test – clean up references
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should leave the buffer unchanged when read pointer is 0', function () {
    // At this point buf.read === 0
    const beforeData = buf.bytes(); // full data
    const beforeLength = buf.length();

    // Invoke compact
    buf.compact();

    // Verify that nothing changed
    assert.strictEqual(buf.read, 0, 'read pointer should remain 0');
    assert.strictEqual(buf.bytes(), beforeData, 'buffer data should be unchanged');
    assert.strictEqual(buf.length(), beforeLength, 'length should be unchanged');
  });

  it('should remove consumed bytes and reset read pointer', function () {
    // Consume two bytes
    const first = buf.getByte();   // consumes 'a'
    const second = buf.getByte();  // consumes 'b'
    assert.strictEqual(first, 'a'.charCodeAt(0));
    assert.strictEqual(second, 'b'.charCodeAt(0));
    assert.strictEqual(buf.read, 2, 'read pointer should be 2 after two gets');

    // Compact the buffer
    buf.compact();

    // After compact, read should be reset to 0
    assert.strictEqual(buf.read, 0, 'read pointer should be reset to 0');

    // Remaining data should be the original data without the consumed bytes
    const expected = 'cdef';
    assert.strictEqual(buf.bytes(), expected, 'buffer should contain only unconsumed bytes');
    assert.strictEqual(buf.length(), expected.length, 'length should match remaining bytes');
  });

  it('should handle compact after reading all bytes (empty buffer)', function () {
    // Read all bytes – explicitly request the full length to ensure the read pointer advances
    const all = buf.getBytes(buf.length()); // consumes entire buffer
    assert.strictEqual(all, 'abcdef', 'getBytes should return full data');
    assert.strictEqual(buf.read, 6, 'read pointer should be at end of buffer');

    // Compact should clear the buffer
    buf.compact();

    // Buffer should now be empty and read reset
    assert.strictEqual(buf.read, 0, 'read pointer should be reset to 0');
    assert.strictEqual(buf.bytes(), '', 'buffer data should be empty');
    assert.strictEqual(buf.length(), 0, 'length should be 0');
  });

  it('should leave the buffer unchanged when read pointer is 0 (JSON case)', function () {
    // Create a buffer that matches the JSON case data.
    const jsonBuf = new node_forge.util.ByteBuffer('abcd');

    // Capture state before compact.
    const beforeData = jsonBuf.bytes();   // full data
    const beforeRead = jsonBuf.read;
    const beforeLength = jsonBuf.length();

    // Invoke compact and capture the return value.
    const ret = jsonBuf.compact();

    // Verify that the same instance is returned.
    assert.strictEqual(ret, jsonBuf, 'compact should return the same buffer instance');

    // Verify that nothing changed.
    assert.strictEqual(jsonBuf.read, beforeRead, 'read pointer should remain 0');
    assert.strictEqual(jsonBuf.bytes(), beforeData, 'buffer data should be unchanged');
    assert.strictEqual(jsonBuf.length(), beforeLength, 'length should be unchanged');
  });

  it('should leave the buffer unchanged when read pointer is 0 (default buffer)', function () {
    // At this point buf.read === 0
    const beforeData = buf.bytes(); // full data
    const beforeLength = buf.length();

    // Invoke compact
    const ret = buf.compact();

    // Verify that the same instance is returned.
    assert.strictEqual(ret, buf, 'compact should return the same buffer instance');

    // Verify that nothing changed
    assert.strictEqual(buf.read, 0, 'read pointer should remain 0');
    assert.strictEqual(buf.bytes(), beforeData, 'buffer data should be unchanged');
    assert.strictEqual(buf.length(), beforeLength, 'length should be unchanged');
  });

  it('should be idempotent – calling compact multiple times does not alter data', function () {
    // Consume three bytes
    buf.getByte(); // 'a'
    buf.getByte(); // 'b'
    buf.getByte(); // 'c'
    assert.strictEqual(buf.read, 3, 'read pointer should be 3 after three gets');

    // First compact
    const firstRet = buf.compact();
    assert.strictEqual(firstRet, buf, 'first compact returns same instance');
    assert.strictEqual(buf.read, 0, 'read pointer reset after first compact');
    const afterFirst = buf.bytes();
    assert.strictEqual(afterFirst, 'def', 'remaining data after first compact');

    // Second compact – buffer is already at read 0, should stay the same
    const secondRet = buf.compact();
    assert.strictEqual(secondRet, buf, 'second compact returns same instance');
    assert.strictEqual(buf.read, 0, 'read pointer stays 0 after second compact');
    assert.strictEqual(buf.bytes(), afterFirst, 'buffer data unchanged after second compact');
  });
});
