let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.ByteBuffer.prototype.getBytes', function(done) {
    // Create a ByteBuffer with known content
    const original = 'Hello, World!';
    const buf = node_forge.util.createBuffer(original);

    // 1. count === 0 should return empty string and not move the read pointer
    let result = buf.getBytes(0);
    assert.strictEqual(result, '', 'getBytes(0) should return empty string');
    // read pointer should still be at 0, so length should be unchanged
    assert.strictEqual(buf.length(), original.length, 'buffer length unchanged after getBytes(0)');

    // 2. count less than length should return that many bytes and advance read pointer
    const countLess = 5;
    result = buf.getBytes(countLess);
    assert.strictEqual(result, original.slice(0, countLess), 'getBytes(count) returns correct slice');
    // read pointer advanced, remaining length should be original length - countLess
    assert.strictEqual(buf.length(), original.length - countLess, 'buffer length reduced after partial read');

    // 3. count greater than remaining length should return only remaining bytes
    const remaining = original.length - countLess;
    const countMore = remaining + 10;
    result = buf.getBytes(countMore);
    assert.strictEqual(result, original.slice(countLess), 'getBytes(>remaining) returns remaining bytes');
    // buffer should now be empty (read pointer at end)
    assert.strictEqual(buf.length(), 0, 'buffer length is zero after reading all remaining bytes');

    // Reset buffer for next test
    const buf2 = node_forge.util.createBuffer(original);

    // 4. count undefined (or omitted) should return all bytes and clear the buffer
    result = buf2.getBytes(); // no argument
    assert.strictEqual(result, original, 'getBytes() without args returns all data');
    // After reading all, buffer should be cleared
    assert.strictEqual(buf2.length(), 0, 'buffer cleared after getBytes() with no count');
    // Also ensure internal data is empty string
    assert.strictEqual(buf2.data, '', 'internal data cleared after getBytes() with no count');

    done();
  });
});