let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.decodeUtf8', function(done) {
        // A set of strings covering ASCII, multi‑byte UTF‑8, emojis, and mixed content.
        const testStrings = [
            '',
            'ASCII only',
            'Café Münchner Kindl',
            'こんにちは世界',
            '😀🚀🌟',
            'Mixed 🌍 text with accents éàü and 中文'
        ];

        testStrings.forEach(original => {
            // Encode the Unicode string to a binary UTF‑8 representation.
            const encoded = node_forge.util.encodeUtf8(original);
            // Decode it back to a Unicode string.
            const decoded = node_forge.util.decodeUtf8(encoded);
            // Verify that the round‑trip yields the original string.
            assert.strictEqual(decoded, original);
        });

        done();
    });
});