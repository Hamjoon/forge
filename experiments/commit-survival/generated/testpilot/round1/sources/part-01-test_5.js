let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.ByteBuffer.prototype.putString', function(done) {
        // Create a ByteBuffer instance
        const buffer = new node_forge.util.ByteBuffer();

        // Test string containing ASCII and multibyte UTF‑8 characters
        const testStr = 'Hello, 世界 🌍';

        // Expected UTF‑8 bytes as hex using Node's Buffer for reference
        const expectedHex = Buffer.from(testStr, 'utf8').toString('hex');

        // Call putString and capture the return value (should be the same buffer)
        const returnVal = buffer.putString(testStr);

        // Verify that the method returns the same ByteBuffer instance (chainable)
        assert.strictEqual(returnVal, buffer, 'putString should return the same ByteBuffer instance');

        // Verify that the internal byte representation matches the expected UTF‑8 encoding
        const actualHex = buffer.toHex();
        assert.strictEqual(actualHex, expectedHex, 'ByteBuffer contents should match UTF‑8 encoding of the string');

        done();
    });
});