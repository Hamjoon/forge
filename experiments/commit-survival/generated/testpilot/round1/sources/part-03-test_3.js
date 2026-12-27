let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.fillWithByte', function(done) {
        // Create an empty ByteBuffer
        let buf = new node_forge.util.ByteBuffer();

        // Fill the buffer with the byte 0xAB ten times
        buf.fillWithByte(0xAB, 10);

        // Verify the length and content
        assert.strictEqual(buf.length(), 10, 'Buffer length should be 10 after first fill');
        for (let i = 0; i < 10; ++i) {
            assert.strictEqual(buf.at(i), 0xAB, `Byte at position ${i} should be 0xAB`);
        }

        // Test that fillWithByte returns the buffer itself (chainable)
        let ret = buf.fillWithByte(0x00, 5);
        assert.strictEqual(ret, buf, 'fillWithByte should return the buffer instance for chaining');

        // Verify the new length and the newly added bytes
        assert.strictEqual(buf.length(), 15, 'Buffer length should be 15 after second fill');
        for (let i = 10; i < 15; ++i) {
            assert.strictEqual(buf.at(i), 0x00, `Byte at position ${i} should be 0x00`);
        }

        done();
    });
});