let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.bytes', function(done) {
        // Create a ByteBuffer and fill it with known data
        const buf = new node_forge.util.ByteBuffer();
        const data = 'Hello, World!';
        buf.putBytes(data); // write data to the buffer

        // Initial read offset should be 0
        assert.strictEqual(buf.read, 0, 'Initial read offset should be 0');

        // 1. Call bytes() without argument – should return the whole string
        const allBytes = buf.bytes();
        assert.strictEqual(allBytes, data, 'bytes() without count should return all data');
        // read offset must remain unchanged
        assert.strictEqual(buf.read, 0, 'read offset should not change after bytes() without count');

        // 2. Call bytes(5) – should return the first 5 characters
        const firstFive = buf.bytes(5);
        assert.strictEqual(firstFive, data.slice(0, 5), 'bytes(5) should return first 5 bytes');
        // read offset must still be unchanged
        assert.strictEqual(buf.read, 0, 'read offset should not change after bytes(count)');

        // 3. Move the read pointer forward and test again
        buf.read = 7; // points to the 'W' in "World!"
        const remaining = buf.bytes();
        assert.strictEqual(remaining, data.slice(7), 'bytes() after moving read should return remaining data');
        // read offset must still be unchanged
        assert.strictEqual(buf.read, 7, 'read offset should stay at 7 after bytes()');

        // 4. Request more bytes than are left – slice should just return what is available
        const tooMany = buf.bytes(100);
        assert.strictEqual(tooMany, data.slice(7), 'bytes(100) should return only the remaining bytes');

        // 5. Edge case: empty buffer
        const emptyBuf = new node_forge.util.ByteBuffer();
        assert.strictEqual(emptyBuf.bytes(), '', 'bytes() on empty buffer should return empty string');
        assert.strictEqual(emptyBuf.bytes(10), '', 'bytes(count) on empty buffer should return empty string');

        done();
    });
});