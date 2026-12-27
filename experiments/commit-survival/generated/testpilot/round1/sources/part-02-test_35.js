let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.toString', function(done) {
        // Simple ASCII string
        const asciiStr = 'Hello, World!';
        const asciiBuf = node_forge.util.createBuffer(asciiStr, 'utf8');
        assert.strictEqual(asciiBuf.toString(), asciiStr, 'ASCII string should round‑trip correctly');

        // String with multibyte UTF‑8 characters
        const utf8Str = 'こんにちは世界 🌍';
        const utf8Buf = node_forge.util.createBuffer(utf8Str, 'utf8');
        assert.strictEqual(utf8Buf.toString(), utf8Str, 'UTF‑8 string with multibyte characters should round‑trip correctly');

        // Empty buffer
        const emptyBuf = node_forge.util.createBuffer('', 'utf8');
        assert.strictEqual(emptyBuf.toString(), '', 'Empty buffer should return empty string');

        done();
    });
});