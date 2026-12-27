let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putBytes', function(done) {
        // Create a buffer with some initial data.
        const initial = 'Hello';
        const buffer = node_forge.util.createBuffer(initial, 'utf8');

        // Verify the initial length matches the string length.
        assert.strictEqual(buffer.length(), initial.length);

        // Append additional bytes using putBytes.
        const extra = ' World';
        buffer.putBytes(extra);

        // The new length should be the sum of the two strings.
        assert.strictEqual(buffer.length(), initial.length + extra.length);

        // Retrieve all bytes from the buffer (this also empties it).
        const result = buffer.getBytes();

        // The concatenated result should match the original strings.
        assert.strictEqual(result, initial + extra);

        done();
    });
});