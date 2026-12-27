let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.getBytes', function(done) {
        // Create a buffer with known content
        const original = 'Hello World';
        const buf = node_forge.util.createBuffer(original, 'utf8');

        // Verify initial length
        assert.strictEqual(buf.length(), original.length, 'Initial length should match input length');

        // Extract first 5 bytes using getBytes (which advances the offset)
        const firstPart = buf.getBytes(5);
        assert.strictEqual(firstPart, 'Hello', 'getBytes(5) should return the first 5 characters');
        // Buffer should now contain the remaining bytes
        assert.strictEqual(buf.length(), original.length - 5, 'Length after getBytes(5) should be reduced');

        // Extract the rest without specifying count
        const rest = buf.getBytes();
        assert.strictEqual(rest, ' World', 'getBytes() without count should return remaining bytes');
        // Buffer should now be empty
        assert.strictEqual(buf.length(), 0, 'Buffer should be empty after extracting all bytes');

        // Edge case: request more bytes than are present
        const shortBuf = node_forge.util.createBuffer('abc', 'utf8');
        const overRead = shortBuf.getBytes(10);
        assert.strictEqual(overRead, 'abc', 'Requesting more bytes than available should return all remaining bytes');
        assert.strictEqual(shortBuf.length(), 0, 'Buffer should be empty after over‑read');

        done();
    });
});