let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.last', function(done) {
        const ByteBuffer = node_forge.util.ByteBuffer;

        // Create a ByteBuffer and add a few bytes
        const bb = new ByteBuffer();
        bb.putByte(0x12);
        bb.putByte(0x34);
        bb.putByte(0x56);

        // Record the offset before calling last()
        const offsetBefore = bb.offset;

        // Call last() and verify the returned value
        const lastByte = bb.last();
        const offsetAfter = bb.offset;

        // The last byte should be the last value we put (0x56)
        assert.strictEqual(lastByte, 0x56, 'last() should return the last byte value');

        // The offset should be unchanged by last()
        assert.strictEqual(offsetBefore, offsetAfter, 'last() should not modify the offset');

        // Move the internal pointer and ensure last() still returns the same value
        // `seek` is not available in some versions of node-forge, so set the offset directly
        bb.offset = 0;          // reset to start
        bb.getByte();           // advance offset by one
        const lastByteAfterSeek = bb.last();
        assert.strictEqual(lastByteAfterSeek, 0x56, 'last() should still return the last byte regardless of current offset');

        done();
    });
});