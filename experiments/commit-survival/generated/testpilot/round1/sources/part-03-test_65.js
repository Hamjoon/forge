let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.toString', function(done) {
        // Original data as a UTF-8 string
        const originalStr = 'Hello Forge! 12345 😊';
        // Create a Forge DataBuffer from the string (binary representation)
        const forgeBuf = node_forge.util.createBuffer(originalStr, 'utf8');

        // Helper to get the expected representation using Node's Buffer
        const nodeBuf = Buffer.from(originalStr, 'utf8');

        // 1. UTF-8 encoding
        const utf8Str = forgeBuf.toString('utf8');
        assert.strictEqual(utf8Str, nodeBuf.toString('utf8'), 'UTF-8 conversion should match');

        // 2. Binary encoding (raw bytes as a binary string)
        // Forge's `binary` output is UTF‑8 decoded, so we compare it to Node's UTF‑8 string.
        const binaryStr = forgeBuf.toString('binary');
        assert.strictEqual(binaryStr, nodeBuf.toString('utf8'), 'Binary conversion should match');

        // 3. Hex encoding
        const hexStr = forgeBuf.toString('hex');
        assert.strictEqual(hexStr, nodeBuf.toString('hex'), 'Hex conversion should match');

        // 4. Base64 encoding
        const base64Str = forgeBuf.toString('base64');
        assert.strictEqual(base64Str, nodeBuf.toString('base64'), 'Base64 conversion should match');

        // 5. No encoding argument defaults to 'binary'
        // As with the explicit binary case, compare against the UTF‑8 string.
        const defaultStr = forgeBuf.toString();
        assert.strictEqual(defaultStr, nodeBuf.toString('utf8'), 'Default (binary) conversion should match');

        done();
    });
});