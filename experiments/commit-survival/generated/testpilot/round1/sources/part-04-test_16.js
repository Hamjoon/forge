let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.getInt16', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Create a buffer and write two 16‑bit integers (one positive, one negative)
        const buf = new ByteBuffer();
        buf.putInt16(0x1234);      // 4660
        buf.putInt16(-0x1234);     // -4660

        // Reset the read offset to the start of the buffer
        buf.seek(0);

        // Read the values back and verify they match what was written
        const first = buf.getInt16();
        const second = buf.getInt16();

        assert.strictEqual(first, 0x1234);
        assert.strictEqual(second, -0x1234);

        // Verify that attempting to read past the end of the buffer throws
        const shortBuf = new ByteBuffer();
        shortBuf.putByte(0x00); // only one byte, not enough for a 16‑bit integer
        shortBuf.seek(0);
        assert.throws(() => shortBuf.getInt16());

        done();
    });
});