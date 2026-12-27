let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.bytes', function(done) {
        // Create a buffer with known content
        const original = 'HelloWorld';
        const buffer = node_forge.util.createBuffer(original, 'utf8');

        // 1. No count supplied → should return the whole content
        const allBytes = buffer.bytes();
        assert.strictEqual(allBytes, original, 'bytes() without count should return the full buffer');

        // 2. Move the read pointer forward (skip "Hello")
        buffer.read = 5; // points to the start of "World"

        // 3. Supply a count smaller than the remaining length
        const threeBytes = buffer.bytes(3);
        assert.strictEqual(threeBytes, 'Wor', 'bytes(3) should return the next 3 bytes from the current read position');

        // 4. Without count again → should return the rest from the same read position
        const restBytes = buffer.bytes();
        assert.strictEqual(restBytes, 'World', 'bytes() after reading should still return the remaining bytes from the current read position');

        // 5. Count larger than remaining bytes → should return up to the end without error
        // The character 'r' is at index 7, so set read to 7 to start from "rld"
        buffer.read = 7; // points to "rld"
        const oversized = buffer.bytes(10);
        assert.strictEqual(oversized, 'rld', 'bytes(count) larger than remaining should return only the available bytes');

        done();
    });
});