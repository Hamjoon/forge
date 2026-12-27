let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.getBytes', function(done) {
    // Create a DataBuffer with known content
    const buf = node_forge.util.createBuffer('abcdef');

    // 1. Read a specific number of bytes (2)
    const firstTwo = buf.getBytes(2);
    assert.strictEqual(firstTwo, 'ab', 'should return first two bytes');
    // internal read pointer should have advanced
    assert.strictEqual(buf.read, 2, 'read pointer should be 2 after reading 2 bytes');

    // 2. Request zero bytes – should return empty string and not move the pointer
    const zero = buf.getBytes(0);
    assert.strictEqual(zero, '', 'zero count should return empty string');
    assert.strictEqual(buf.read, 2, 'read pointer should remain unchanged after zero count');

    // 3. Read the rest of the buffer (no count argument)
    const rest = buf.getBytes(); // reads all remaining bytes
    assert.strictEqual(rest, 'cdef', 'should return the remaining bytes');
    // After reading all, the buffer should be cleared
    assert.strictEqual(buf.length(), 0, 'buffer should be empty after full read');
    assert.strictEqual(buf.read, 0, 'read pointer should be reset after clear');

    // 4. Subsequent reads on an empty buffer should yield empty strings
    const afterClear = buf.getBytes(1);
    assert.strictEqual(afterClear, '', 'reading from an empty buffer should return empty string');

    done();
  });
});