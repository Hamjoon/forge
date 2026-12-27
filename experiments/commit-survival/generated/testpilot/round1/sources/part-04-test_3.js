let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.length', function(done) {
        // Create a buffer from a UTF-8 string
        const input = 'hello';
        const buffer = node_forge.util.createBuffer(input, 'utf8');

        // Initial length should match the byte length of the input string
        assert.strictEqual(buffer.length(), Buffer.byteLength(input, 'utf8'));

        // Append raw bytes and verify length increases accordingly
        const extra = 'world';
        buffer.putBytes(extra);
        assert.strictEqual(buffer.length(), Buffer.byteLength(input + extra, 'utf8'));

        // Append a 32‑bit integer (4 bytes) and verify length again
        const beforeIntLength = buffer.length();
        buffer.putInt32(12345);
        assert.strictEqual(buffer.length(), beforeIntLength + 4);

        // Ensure length reflects the total number of bytes stored
        const totalExpected = Buffer.byteLength(input + extra, 'utf8') + 4;
        assert.strictEqual(buffer.length(), totalExpected);

        done();
    });
});