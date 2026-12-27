let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.util.ByteBuffer.prototype.getBytes', function(done) {
    // Create a buffer with known content
    const original = 'abcdefghijklmnopqrstuvwxyz';
    const buf = node_forge.util.createBuffer(original);

    // 1. count === 0 should return empty string and not move the read pointer
    let result = buf.getBytes(0);
    assert.strictEqual(result, '', 'getBytes(0) should return empty string');
    assert.strictEqual(buf.read, 0, 'read pointer should not advance for count 0');
    assert.strictEqual(buf.length(), original.length, 'buffer length should stay unchanged');

    // 2. count > 0 but less than remaining length
    result = buf.getBytes(5);
    assert.strictEqual(result, 'abcde', 'first 5 bytes should be returned');
    assert.strictEqual(buf.read, 5, 'read pointer should advance by 5');
    assert.strictEqual(buf.length(), original.length - 5, 'remaining length should be reduced');

    // 3. count larger than remaining bytes – should clamp to available bytes
    const remaining = original.length - 5;
    result = buf.getBytes(remaining + 10); // request more than available
    assert.strictEqual(result, original.slice(5), 'should return all remaining bytes');
    assert.strictEqual(buf.read, original.length, 'read pointer should be at end of data');

    // 4. calling getBytes() with no argument should return all remaining (none) and clear buffer
    result = buf.getBytes(); // no more data left
    assert.strictEqual(result, '', 'no remaining data should yield empty string');
    assert.strictEqual(buf.length(), 0, 'buffer should be cleared (length 0)');
    assert.strictEqual(buf.read, 0, 'read pointer should be reset after clear');

    // 5. After clear, buffer can be reused – add new data and read all at once
    const newData = '12345';
    const newBuf = node_forge.util.createBuffer(newData);
    result = newBuf.getBytes(); // read all without count
    assert.strictEqual(result, newData, 'reading all bytes without count should return full data');
    assert.strictEqual(newBuf.length(), 0, 'buffer should be empty after full read');
    assert.strictEqual(newBuf.read, 0, 'read pointer should be reset after clear');

    done();
  });
});