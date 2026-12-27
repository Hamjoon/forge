let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.util.ByteBuffer.prototype.getInt16', function (done) {
    const ByteBuffer = node_forge.util.ByteBuffer;

    // Create a buffer and write two 16‑bit integers (one positive, one negative)
    const writeBuf = new ByteBuffer();
    writeBuf.putInt16(0x1234);      // 4660
    writeBuf.putInt16(-0x1234);     // -4660

    // Extract the raw bytes and create a fresh buffer for reading.
    // This avoids the need for a `seek` method, which is not present in
    // the version of node‑forge used in the test environment.
    const readBuf = new ByteBuffer(writeBuf.getBytes());

    // Read the values back and verify they match what was written
    const first = readBuf.getInt16();
    const second = readBuf.getInt16();

    assert.strictEqual(first, 0x1234);
    assert.strictEqual(second, -0x1234);

    // Verify that attempting to read past the end of the buffer throws
    const shortWriteBuf = new ByteBuffer();
    shortWriteBuf.putByte(0x00); // only one byte, not enough for a 16‑bit integer

    // Again, create a fresh buffer for reading.
    const shortReadBuf = new ByteBuffer(shortWriteBuf.getBytes());

    assert.throws(() => shortReadBuf.getInt16());

    done();
  });
});