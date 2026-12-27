let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.ByteBuffer.prototype.truncate', function(done) {
        // Create a ByteBuffer and fill it with known data
        const bb = new node_forge.util.ByteBuffer();
        bb.putBytes('HelloWorld'); // 10 bytes

        // Verify initial state
        assert.strictEqual(bb.length(), 10, 'Initial length should be 10');
        assert.strictEqual(bb.toString(), 'HelloWorld', 'Initial content should match');

        // Truncate the last 5 bytes
        bb.truncate(5);

        // Verify the buffer after truncation
        assert.strictEqual(bb.length(), 5, 'Length after truncation should be 5');
        assert.strictEqual(bb.toString(), 'Hello', 'Content after truncation should be "Hello"');

        done();
    });
});