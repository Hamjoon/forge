let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.putByte', function(done) {
        // Create a new ByteBuffer instance
        let buffer = new node_forge.util.ByteBuffer();

        // Initially the buffer should be empty
        assert.strictEqual(buffer.length(), 0, 'Buffer should start empty');

        // Put a single byte (0xAB) into the buffer
        buffer.putByte(0xAB);

        // After putting a byte, the length (bytes remaining to read) should be 1
        assert.strictEqual(buffer.length(), 1, 'Buffer length should be 1 after putByte');

        // Retrieve the byte we just stored
        let retrieved = buffer.getByte();

        // The retrieved byte should match the one we inserted
        assert.strictEqual(retrieved, 0xAB, 'Retrieved byte should equal the inserted byte');

        // After reading, the number of bytes remaining (length) is now 0
        assert.strictEqual(buffer.length(), 0, 'Buffer length should be 0 after getByte');

        // The total size of the buffer (bytes written) remains 1
        assert.strictEqual(buffer.size(), 1, 'Buffer size should remain 1 after getByte');

        done();
    });
});