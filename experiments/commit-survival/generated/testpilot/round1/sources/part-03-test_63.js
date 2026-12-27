let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.util.DataBuffer.prototype.toString', function(done) {
        // Create a buffer from a UTF‑8 string containing ASCII and non‑ASCII characters.
        // Use Unicode escape sequences to avoid source‑file encoding issues.
        const utf8Str = 'Hello, \u4e16\u754c';   // "Hello, 世界"
        const bufUtf8 = node_forge.util.createBuffer(utf8Str, 'utf8');

        // Default (no encoding) should behave like 'binary'
        assert.strictEqual(bufUtf8.toString(), bufUtf8.toString('binary'));

        // Explicit UTF‑8 encoding should return the original string
        assert.strictEqual(bufUtf8.toString('utf8'), utf8Str);

        // Binary encoding should produce a string whose char codes match the original bytes
        const binaryResult = bufUtf8.toString('binary');
        const expectedBinary = Buffer.from(utf8Str, 'utf8').toString('binary');
        assert.strictEqual(binaryResult, expectedBinary);

        // Hex encoding should match the known hex representation of the bytes
        const bufHex = node_forge.util.createBuffer('Hello', 'utf8');
        assert.strictEqual(bufHex.toString('hex'), '48656c6c6f');

        done();
    });
});