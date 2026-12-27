let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putBytes', function(done) {
        // Create an empty ByteBuffer
        const buffer = node_forge.util.createBuffer();

        // Initially the buffer should be empty
        assert.strictEqual(buffer.length(), 0, 'Buffer should start empty');

        // Put some bytes and verify length and content
        buffer.putBytes('abc');
        assert.strictEqual(buffer.length(), 3, 'Length should be 3 after putting "abc"');
        assert.strictEqual(buffer.bytes(), 'abc', 'Content should be "abc"');

        // Test chaining: putBytes should return the same buffer instance
        const ret = buffer.putBytes('def');
        assert.strictEqual(ret, buffer, 'putBytes should return the same buffer for chaining');

        // Verify the new length and concatenated content
        assert.strictEqual(buffer.length(), 6, 'Length should be 6 after adding "def"');
        assert.strictEqual(buffer.bytes(), 'abcdef', 'Content should be "abcdef" after chaining');

        // Ensure that further calls continue to work
        buffer.putBytes('12345');
        assert.strictEqual(buffer.length(), 11, 'Length should be 11 after adding "12345"');
        assert.strictEqual(buffer.bytes(), 'abcdef12345', 'Content should be "abcdef12345"');

        done();
    });
});