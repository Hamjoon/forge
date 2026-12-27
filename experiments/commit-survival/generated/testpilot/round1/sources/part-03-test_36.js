let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putString', function(done) {
        // Create a fresh DataBuffer instance
        const buffer = new node_forge.util.DataBuffer();

        // Put a simple ASCII string and verify length and content
        buffer.putString('abc');
        assert.strictEqual(buffer.length(), 3);
        assert.strictEqual(buffer.bytes(), 'abc');

        // Verify that putString is chainable and that multiple calls concatenate correctly
        buffer.putString('def').putString('ghi');
        assert.strictEqual(buffer.length(), 9);
        assert.strictEqual(buffer.bytes(), 'abcdefghi');

        // Verify handling of a character whose code point is > 127 (0xFF)
        const buffer2 = new node_forge.util.DataBuffer();
        buffer2.putString('\u00FF'); // character with code point 255
        assert.strictEqual(buffer2.length(), 1);

        // `bytes()` may return a string (older versions) or a Buffer/Uint8Array (newer versions).
        // Normalise the result to obtain the numeric byte value.
        const raw = buffer2.bytes();
        const code = (typeof raw === 'string') ? raw.charCodeAt(0) : raw[0];
        assert.strictEqual(code, 255);

        done();
    });
});