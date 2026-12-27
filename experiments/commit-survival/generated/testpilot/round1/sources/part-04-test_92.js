let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.text.utf8.decode', function(done) {
        // Helper to convert a hex string to a byte array
        function hexToBytes(hex) {
            const bytes = [];
            for (let i = 0; i < hex.length; i += 2) {
                bytes.push(parseInt(hex.substr(i, 2), 16));
            }
            return bytes;
        }

        // 1. Empty input should return an empty string
        assert.strictEqual(node_forge.util.text.utf8.decode([]), '');

        // 2. Simple ASCII string "Hello"
        const asciiBytes = [72, 101, 108, 108, 111]; // "Hello"
        assert.strictEqual(node_forge.util.text.utf8.decode(asciiBytes), 'Hello');

        // 3. Multi‑byte character: CHECK MARK (U+2713) → 0xE2 0x9C 0x93
        const checkMarkBytes = [0xE2, 0x9C, 0x93];
        assert.strictEqual(node_forge.util.text.utf8.decode(checkMarkBytes), '✓');

        // 4. Emoji: GRINNING FACE (U+1F600) → 0xF0 0x9F 0x98 0x80
        const emojiBytes = [0xF0, 0x9F, 0x98, 0x80];
        assert.strictEqual(node_forge.util.text.utf8.decode(emojiBytes), '😀');

        // 5. Mixed string: "Hello ✓😀"
        const mixedHex = '48656c6c6f20e29c93f09f9880'; // "Hello " + check mark + emoji
        const mixedBytes = hexToBytes(mixedHex);
        assert.strictEqual(node_forge.util.text.utf8.decode(mixedBytes), 'Hello ✓😀');

        done();
    });
});