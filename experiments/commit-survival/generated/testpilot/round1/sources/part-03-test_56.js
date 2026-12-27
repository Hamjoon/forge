let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.compact', function(done) {
        // Create a DataBuffer and write 5 bytes
        const buffer = new node_forge.util.DataBuffer();
        buffer.putByte(1);
        buffer.putByte(2);
        buffer.putByte(3);
        buffer.putByte(4);
        buffer.putByte(5);

        // Read first two bytes to advance the read pointer
        const firstTwo = buffer.getBytes(2);
        assert.strictEqual(firstTwo.charCodeAt(0), 1);
        assert.strictEqual(firstTwo.charCodeAt(1), 2);
        // Verify internal pointers before compact
        assert.strictEqual(buffer.read, 2);
        assert.strictEqual(buffer.write, 5);

        // Perform compact
        const ret = buffer.compact();
        // compact should return the same instance
        assert.strictEqual(ret, buffer);
        // After compact, read should be reset and write adjusted
        assert.strictEqual(buffer.read, 0);
        assert.strictEqual(buffer.write, 3);

        // The remaining bytes should be the last three that were not read
        const remaining = buffer.getBytes(3);
        assert.strictEqual(remaining.charCodeAt(0), 3);
        assert.strictEqual(remaining.charCodeAt(1), 4);
        assert.strictEqual(remaining.charCodeAt(2), 5);

        // Verify that compact does nothing when read == 0
        const buffer2 = new node_forge.util.DataBuffer();
        buffer2.putByte(10);
        buffer2.putByte(20);
        // No reads performed, read == 0
        const beforeWrite = buffer2.write;
        const beforeDataView = buffer2.data;
        const ret2 = buffer2.compact();
        assert.strictEqual(ret2, buffer2);
        assert.strictEqual(buffer2.read, 0);
        assert.strictEqual(buffer2.write, beforeWrite);
        assert.strictEqual(buffer2.data, beforeDataView);

        done();
    });
});