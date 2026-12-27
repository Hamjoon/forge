let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.bytes', function(done) {
        // Create a DataBuffer with known content
        const input = 'HelloWorld';
        const buffer = node_forge.util.createBuffer(input, 'utf8');

        // Verify initial length matches the input string length
        assert.strictEqual(buffer.length(), input.length);

        // Retrieve the first 5 bytes
        const firstPart = buffer.bytes(5);
        assert.strictEqual(firstPart, 'Hello');

        // After extracting 5 bytes, the buffer should have 5 bytes left
        assert.strictEqual(buffer.length(), 5);

        // Retrieve the remaining bytes without specifying a count
        const remaining = buffer.bytes();
        assert.strictEqual(remaining, 'World');

        // The buffer should now be empty
        assert.strictEqual(buffer.length(), 0);

        // Calling bytes() on an empty buffer should return an empty string
        const empty = buffer.bytes();
        assert.strictEqual(empty, '');

        done();
    });
});