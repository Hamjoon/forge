let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.clear', function(done) {
        // Create a ByteBuffer with some initial data
        const initialString = 'Hello, world!';
        const buf = new node_forge.util.ByteBuffer(initialString, 'utf8');

        // Verify that the buffer contains the expected data
        assert.strictEqual(buf.length(), initialString.length, 'Initial length should match string length');
        assert.strictEqual(buf.getBytes(), initialString, 'Initial content should match the string');

        // Clear the buffer
        buf.clear();

        // After clearing, the buffer should be empty
        assert.strictEqual(buf.length(), 0, 'Length after clear should be 0');
        // getBytes() without arguments returns the remaining bytes, which should be empty
        assert.strictEqual(buf.getBytes(), '', 'Content after clear should be empty');

        done();
    });
});