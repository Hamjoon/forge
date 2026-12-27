let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.getBytes', function(done) {
        // Create a DataBuffer (ByteStringBuffer) with known content
        const originalString = 'Hello World';
        const buffer = new node_forge.util.ByteStringBuffer(originalString, 'utf8');

        // 1. Retrieve the first 5 bytes
        const firstPart = buffer.getBytes(5);
        assert.strictEqual(firstPart, 'Hello', 'First 5 bytes should be "Hello"');

        // 2. Retrieve the rest without specifying a count
        const rest = buffer.getBytes();
        assert.strictEqual(rest, ' World', 'Remaining bytes should be " World"');

        // 3. Buffer should now be exhausted; further calls return empty string
        const empty = buffer.getBytes(1);
        assert.strictEqual(empty, '', 'Reading past the end should return an empty string');

        // 4. Verify that calling getBytes with a count larger than remaining returns all remaining bytes
        const freshBuffer = new node_forge.util.ByteStringBuffer('ABC', 'utf8');
        const overRead = freshBuffer.getBytes(10); // request more than available
        assert.strictEqual(overRead, 'ABC', 'Requesting more bytes than available should return all remaining bytes');

        done();
    });
});