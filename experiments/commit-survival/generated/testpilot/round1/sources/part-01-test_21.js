let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.bytes', function(done) {
        // Prepare a known byte string
        const data = 'HelloWorld';
        // Create a ByteBuffer with raw encoding (so each character is a byte)
        const buffer = new node_forge.util.ByteBuffer(data, 'raw');

        // Initial read offset should be 0
        assert.strictEqual(buffer.read, 0);

        // bytes() without a count returns the whole buffer contents
        const all = buffer.bytes();
        assert.strictEqual(all, data);
        // The read offset must remain unchanged
        assert.strictEqual(buffer.read, 0);

        // bytes(count) returns the first `count` bytes without moving the offset
        const first5 = buffer.bytes(5);
        assert.strictEqual(first5, data.slice(0, 5));
        // Offset still unchanged
        assert.strictEqual(buffer.read, 0);

        // getBytes(count) should advance the read offset
        const get5 = buffer.getBytes(5);
        assert.strictEqual(get5, data.slice(0, 5));
        assert.strictEqual(buffer.read, 5);

        // After advancing, bytes() should return the remaining bytes
        const remaining = buffer.bytes();
        assert.strictEqual(remaining, data.slice(5));

        done();
    });
});