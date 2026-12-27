let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.encodeUtf8', function(done) {
        // A string containing ASCII, multibyte UTF‑8 characters and an emoji
        const original = 'Hello, 世界 🌍';

        // Encode the string to a binary (byte) string
        const encoded = node_forge.util.encodeUtf8(original);
        // Verify that the encoded length matches the UTF‑8 byte length
        const expectedByteLength = Buffer.from(original, 'utf8').length;
        assert.strictEqual(encoded.length, expectedByteLength, 'Encoded byte length should match UTF‑8 byte length');

        // Decode back to a JavaScript string
        const decoded = node_forge.util.decodeUtf8(encoded);
        // The round‑trip should give us the original string
        assert.strictEqual(decoded, original, 'Decoded string should equal the original');

        done();
    });
});