let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.last', function(done) {
        // Create an empty DataBuffer
        const buf = node_forge.util.createBuffer();

        // When empty, `last()` returns NaN (as per node-forge implementation)
        assert.ok(Number.isNaN(buf.last()), 'last() on an empty buffer should be NaN');

        // Add a few bytes
        buf.putByte(0x00);
        buf.putByte(0x7F);
        buf.putByte(0xFF);

        // Verify the buffer length is as expected
        assert.strictEqual(buf.length(), 3);

        // `last()` should return the value of the last byte added (0xFF)
        assert.strictEqual(buf.last(), 0xFF);

        // Ensure calling `last()` does not modify the buffer length
        assert.strictEqual(buf.length(), 3);

        done();
    });
});