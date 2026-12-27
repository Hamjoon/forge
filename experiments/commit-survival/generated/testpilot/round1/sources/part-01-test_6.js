let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putString', function(done) {
        // Create a new ByteBuffer instance
        let buffer = new node_forge.util.ByteBuffer();

        // Put a simple ASCII string into the buffer
        buffer.putString('Hello');

        // The internal data should now equal the string we added
        assert.strictEqual(buffer.data, 'Hello');

        // The write offset (length) should be at the end of the string (5 bytes)
        assert.strictEqual(buffer.length(), 5);

        // Append another string to test chaining / concatenation
        buffer.putString(' World');

        // Verify the concatenated data and updated offset
        assert.strictEqual(buffer.data, 'Hello World');
        assert.strictEqual(buffer.length(), 11);

        // Reset the read offset to the start and read back the full string
        buffer.seek(0);
        let result = buffer.getString(11);
        assert.strictEqual(result, 'Hello World');

        // Also verify that putting an empty string does not change the buffer
        buffer.putString('');
        assert.strictEqual(buffer.data, 'Hello World');
        assert.strictEqual(buffer.length(), 11);

        done();
    });
});