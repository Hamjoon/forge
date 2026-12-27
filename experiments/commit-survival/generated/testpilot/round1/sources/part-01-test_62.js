let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.getBytes', function(done) {
    // Create a DataBuffer with known binary content
    const original = 'abcdef';
    const buf = node_forge.util.createBuffer(original, 'binary');

    // 1. getBytes(0) should return an empty string and NOT modify the buffer
    let empty = buf.getBytes(0);
    assert.strictEqual(empty, '', 'getBytes(0) should return empty string');
    // Buffer should still contain the original data
    assert.strictEqual(buf.length(), original.length, 'buffer length unchanged after getBytes(0)');

    // 2. getBytes(3) should return the first three bytes and advance the read pointer
    let firstThree = buf.getBytes(3);
    assert.strictEqual(firstThree, 'abc', 'first three bytes should be "abc"');
    // Remaining length should be original length - 3
    assert.strictEqual(buf.length(), original.length - 3, 'buffer length after reading 3 bytes');

    // 3. getBytes(2) should return the next two bytes
    let nextTwo = buf.getBytes(2);
    assert.strictEqual(nextTwo, 'de', 'next two bytes should be "de"');

    // 4. getBytes() with no argument should return the rest ('f') and clear the buffer
    let rest = buf.getBytes();
    assert.strictEqual(rest, 'f', 'remaining byte should be "f"');
    // After reading all, the buffer should be cleared (length 0)
    assert.strictEqual(buf.length(), 0, 'buffer should be empty after reading all bytes');

    // 5. When the buffer is empty, getBytes() should return an empty string
    let emptyAfterClear = buf.getBytes();
    assert.strictEqual(emptyAfterClear, '', 'getBytes on empty buffer should return empty string');

    // 6. Test count larger than remaining bytes
    const buf2 = node_forge.util.createBuffer('12345', 'binary');
    // Read 2 bytes first
    assert.strictEqual(buf2.getBytes(2), '12', 'first two bytes "12"');
    // Now request more bytes than remain (request 10, only 3 left)
    const overRead = buf2.getBytes(10);
    assert.strictEqual(overRead, '345', 'over-read should return only remaining bytes "345"');
    // Buffer should be cleared after over-read
    assert.strictEqual(buf2.length(), 0, 'buffer should be empty after over-read');

    done();
  });
});