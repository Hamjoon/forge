let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.ByteBuffer.prototype.compact', function(done) {
    // --- Scenario 1: read > 0 ---
    // Create a ByteBuffer with known content.
    let buf = new node_forge.util.ByteBuffer('abcdef');

    // Read the first two bytes; this advances the internal read pointer.
    let first = buf.getBytes(2);
    assert.strictEqual(first, 'ab', 'First two bytes should be "ab"');
    assert.strictEqual(buf.read, 2, 'Read pointer should be 2 after getBytes');

    // Call compact and verify it returns the same instance.
    let ret = buf.compact();
    assert.strictEqual(ret, buf, 'compact should return the same ByteBuffer instance');

    // After compact, the read pointer must be reset and the data sliced.
    assert.strictEqual(buf.read, 0, 'Read pointer should be reset to 0 after compact');
    assert.strictEqual(buf.data, 'cdef', 'Data should be sliced to remaining bytes');

    // --- Scenario 2: read == 0 (no-op) ---
    let buf2 = new node_forge.util.ByteBuffer('12345');
    assert.strictEqual(buf2.read, 0, 'Initial read pointer should be 0');

    let ret2 = buf2.compact();
    assert.strictEqual(ret2, buf2, 'compact should return the same ByteBuffer instance when read is 0');
    assert.strictEqual(buf2.read, 0, 'Read pointer should remain 0 after compact');
    assert.strictEqual(buf2.data, '12345', 'Data should remain unchanged when read is 0');

    done();
  });
});