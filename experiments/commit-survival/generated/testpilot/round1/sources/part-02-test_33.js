let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.compact', function(done) {
        // Create a ByteBuffer and fill it with known data
        const bb = new node_forge.util.ByteBuffer();
        bb.putBytes('HelloWorld'); // 10 bytes total

        // Consume the first 5 bytes
        const consumed = bb.getBytes(5);
        assert.strictEqual(consumed, 'Hello', 'First part should be "Hello"');

        // At this point the internal offset is 5, length (remaining) is 5,
        // but the total buffer size is still 10.
        // Use .size() to check the total size before compact.
        assert.strictEqual(bb.size(), 10, 'Total size before compact should be 10');

        // Compact the buffer: it should discard the consumed bytes
        bb.compact();

        // After compact, offset is reset to 0 and the buffer now only contains the remaining bytes.
        // Both .size() and .length() should now report 5.
        assert.strictEqual(bb.size(), 5, 'Total size after compact should be 5');
        assert.strictEqual(bb.length(), 5, 'Remaining length after compact should be 5');

        // Reading the remaining bytes should give us the second half of the original string
        const remaining = bb.getBytes(5);
        assert.strictEqual(remaining, 'World', 'Remaining part should be "World"');

        // Ensure that further reads return empty string (buffer exhausted)
        const empty = bb.getBytes(1);
        assert.strictEqual(empty, '', 'Buffer should be exhausted after reading all bytes');

        done();
    });
});