let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.DataBuffer.prototype.putString', function(done) {
        // Create a new DataBuffer instance
        let buffer = new node_forge.util.DataBuffer();

        // Test string to encode
        const testString = 'Hello, 世界';

        // Use putString (which should delegate to putBytes with 'utf16')
        buffer.putString(testString);

        // Retrieve the raw bytes from the buffer
        // DataBuffer stores its data in the `data` property; some versions expose a `bytes()` helper
        const result = typeof buffer.bytes === 'function' ? buffer.bytes() : buffer.data;

        // Expected UTF‑16 encoding of the test string using node-forge's helper
        const expected = node_forge.util.encodeUtf16(testString);

        // Verify that the buffer contains exactly the UTF‑16 encoded bytes
        assert.strictEqual(result, expected);

        done();
    });
});