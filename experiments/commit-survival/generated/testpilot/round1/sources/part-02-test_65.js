let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.bytes', function(done) {
        // Create a DataBuffer with a known string.
        const data = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const buf = node_forge.util.createBuffer(data);

        // When no count is supplied, the whole remaining buffer should be returned.
        assert.strictEqual(buf.bytes(), data, 'bytes() without count should return the full buffer');

        // When a count is supplied, exactly that many bytes from the current read offset should be returned.
        assert.strictEqual(buf.bytes(5), 'ABCDE', 'bytes(5) should return the first five characters');

        // Manually move the read offset and test again.
        buf.read = 10; // points to the character 'K'

        // Without a count, it should return from the new read offset to the end.
        assert.strictEqual(
            buf.bytes(),
            'KLMNOPQRSTUVWXYZ',
            'bytes() after moving read offset should return the tail of the buffer'
        );

        // With a count, it should return a slice starting at the read offset.
        assert.strictEqual(
            buf.bytes(3),
            'KLM',
            'bytes(3) after moving read offset should return three characters starting at that offset'
        );

        done();
    });
});