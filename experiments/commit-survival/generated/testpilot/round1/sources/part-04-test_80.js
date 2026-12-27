let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.encodeUtf8', function(done) {
        // Test empty string
        let emptyEncoded = node_forge.util.encodeUtf8('');
        assert.strictEqual(emptyEncoded, '', 'Encoding an empty string should return an empty string');

        // Test ASCII characters (should be unchanged)
        let ascii = 'Hello, World!';
        let asciiEncoded = node_forge.util.encodeUtf8(ascii);
        assert.strictEqual(asciiEncoded, ascii, 'ASCII characters should remain unchanged after UTF-8 encoding');

        // Test a multi-byte Unicode character
        // U+2713 CHECK MARK → UTF-8 bytes: 0xE2 0x9C 0x93
        let checkMark = '✓';
        let encoded = node_forge.util.encodeUtf8(checkMark);
        // Convert the resulting binary string to an array of byte values
        let bytes = [];
        for (let i = 0; i < encoded.length; ++i) {
            bytes.push(encoded.charCodeAt(i));
        }
        assert.deepStrictEqual(bytes, [0xE2, 0x9C, 0x93], 'UTF-8 encoding of "✓" should match expected byte sequence');

        // Test a string with mixed characters
        let mixed = 'A✓Ω';
        // Expected UTF-8 bytes:
        // 'A' -> 0x41
        // '✓' -> 0xE2 0x9C 0x93
        // 'Ω' (U+03A9) -> 0xCE 0xA9
        let expectedBytes = [0x41, 0xE2, 0x9C, 0x93, 0xCE, 0xA9];
        let mixedEncoded = node_forge.util.encodeUtf8(mixed);
        let mixedBytes = [];
        for (let i = 0; i < mixedEncoded.length; ++i) {
            mixedBytes.push(mixedEncoded.charCodeAt(i));
        }
        assert.deepStrictEqual(mixedBytes, expectedBytes, 'UTF-8 encoding of mixed string should match expected byte sequence');

        done();
    });
});