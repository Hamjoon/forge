let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.util.text.utf16.decode', function(done) {
        // Helper to build a binary string from an array of byte values
        function bytesFromArray(arr) {
            return String.fromCharCode.apply(null, arr);
        }

        // Test 1: Simple ASCII string "Hello" encoded in UTF-16BE
        const helloBytes = bytesFromArray([
            0x00, 0x48, // H
            0x00, 0x65, // e
            0x00, 0x6C, // l
            0x00, 0x6C, // l
            0x00, 0x6F  // o
        ]);
        const helloDecoded = node_forge.util.text.utf16.decode(helloBytes);
        assert.strictEqual(helloDecoded, 'Hello');

        // Test 2: String containing a surrogate pair (😀 U+1F600)
        // UTF-16BE representation: 0xD83D 0xDE00
        const emojiBytes = bytesFromArray([
            0xD8, 0x3D, // high surrogate
            0xDE, 0x00  // low surrogate
        ]);
        const emojiDecoded = node_forge.util.text.utf16.decode(emojiBytes);
        assert.strictEqual(emojiDecoded, '😀');

        // Test 3: Mixed ASCII and emoji "A😀B"
        const mixedBytes = bytesFromArray([
            0x00, 0x41, // 'A'
            0xD8, 0x3D, // high surrogate (😀)
            0xDE, 0x00, // low surrogate (😀)
            0x00, 0x42  // 'B'
        ]);
        const mixedDecoded = node_forge.util.text.utf16.decode(mixedBytes);
        assert.strictEqual(mixedDecoded, 'A😀B');

        done();
    });
});