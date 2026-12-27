let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.DataBuffer.prototype.getInt16', function (done) {
    // Create a new DataBuffer (ByteBuffer)
    var buffer = node_forge.util.createBuffer();

    // Write a positive and a negative 16‑bit integer (big‑endian)
    buffer.putInt16(0x1234);   // 4660
    buffer.putInt16(-0x1234);  // -4660

    // Reset the read offset to the start of the buffer
    // In recent versions of node‑forge the method is `reset()`
    buffer.reset();

    // Read back the values
    var first = buffer.getInt16();
    var second = buffer.getInt16();

    // Verify that getInt16 returns the correct signed integers
    assert.strictEqual(first, 0x1234);
    assert.strictEqual(second, -0x1234);

    done();
  });
});