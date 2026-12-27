let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.length', function(done) {
        // Create a buffer with initial data "hello"
        const initialStr = 'hello';
        const buffer = node_forge.util.createBuffer(initialStr, 'utf8');

        // Length should equal the number of bytes in "hello" (5)
        assert.strictEqual(buffer.length(), initialStr.length, 'Initial length should be 5');

        // Append more data "world"
        const extraStr = 'world';
        buffer.putBytes(extraStr);

        // Length should now be 10 (5 + 5)
        assert.strictEqual(buffer.length(), initialStr.length + extraStr.length, 'Length after putBytes should be 10');

        // Read 3 bytes from the buffer
        const readBytes = buffer.getBytes(3);
        assert.strictEqual(readBytes, initialStr.slice(0, 3), 'Read bytes should match the first three characters');

        // After reading 3 bytes, length should decrease by 3 (now 7)
        assert.strictEqual(buffer.length(), 7, 'Length after reading 3 bytes should be 7');

        // Read the remaining bytes to empty the buffer
        buffer.getBytes(buffer.length());

        // Buffer should now be empty, length should be 0
        assert.strictEqual(buffer.length(), 0, 'Length after emptying buffer should be 0');

        done();
    });
});