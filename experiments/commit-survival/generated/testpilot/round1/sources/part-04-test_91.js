let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.text.utf8.decode', function(done) {
        // ASCII only
        const asciiBytes = [72, 101, 108, 108, 111]; // "Hello"
        const asciiStr = node_forge.util.text.utf8.decode(asciiBytes);
        assert.strictEqual(asciiStr, 'Hello');

        // Single 3‑byte UTF‑8 character (✓)
        const checkBytes = [0xE2, 0x9C, 0x93];
        const checkStr = node_forge.util.text.utf8.decode(checkBytes);
        assert.strictEqual(checkStr, '✓');

        // Single 4‑byte UTF‑8 character (😀)
        const emojiBytes = [0xF0, 0x9F, 0x98, 0x80];
        const emojiStr = node_forge.util.text.utf8.decode(emojiBytes);
        assert.strictEqual(emojiStr, '😀');

        // Mixed string: "Hello ✓ 😀"
        const mixedBytes = [
            72, 101, 108, 108, 111, 32, // "Hello "
            0xE2, 0x9C, 0x93,           // "✓"
            32,                         // " "
            0xF0, 0x9F, 0x98, 0x80      // "😀"
        ];
        const mixedStr = node_forge.util.text.utf8.decode(mixedBytes);
        assert.strictEqual(mixedStr, 'Hello ✓ 😀');

        // Empty input
        const emptyStr = node_forge.util.text.utf8.decode([]);
        assert.strictEqual(emptyStr, '');

        done();
    });
});