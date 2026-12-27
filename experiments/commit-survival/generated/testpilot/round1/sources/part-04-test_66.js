let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.util.DataBuffer.prototype.clear', function(done) {
    // Create a new DataBuffer and write some data to it
    const buffer = new node_forge.util.DataBuffer();
    // Write a few bytes so the internal state is non‑empty
    buffer.putByte(0x41); // 'A'
    buffer.putByte(0x42); // 'B'
    buffer.putByte(0x43); // 'C'

    // Verify that the buffer is indeed populated before clearing
    assert.ok(buffer.data.byteLength > 0, 'buffer should have data before clear');
    assert.ok(buffer.write > 0, 'write offset should be > 0 before clear');

    // Call clear and capture the return value
    const ret = buffer.clear();

    // The method should return the same instance (this)
    assert.strictEqual(ret, buffer, 'clear() should return the same DataBuffer instance');

    // After clearing, the internal DataView should be empty (0‑length)
    assert.strictEqual(buffer.data.byteLength, 0, 'data should be an empty ArrayBuffer after clear');

    // read and write offsets should be reset to 0
    assert.strictEqual(buffer.read, 0, 'read offset should be reset to 0 after clear');
    assert.strictEqual(buffer.write, 0, 'write offset should be reset to 0 after clear');

    done();
  });
});