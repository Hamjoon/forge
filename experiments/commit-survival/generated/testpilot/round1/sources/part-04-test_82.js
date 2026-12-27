let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.encodeUtf8', function(done) {
        // Simple round‑trip test with ASCII and multibyte characters
        const original = 'Hello, 世界 🌍';
        const encoded = node_forge.util.encodeUtf8(original);
        const decoded = node_forge.util.decodeUtf8(encoded);
        assert.strictEqual(decoded, original, 'decodeUtf8 should return the original string');

        // Verify that a known Unicode character is encoded to the correct UTF‑8 bytes
        const checkChar = '✓'; // U+2713
        const encodedCheck = node_forge.util.encodeUtf8(checkChar);
        const hex = node_forge.util.bytesToHex(encodedCheck);
        // UTF‑8 for U+2713 is 0xE2 0x9C 0x93
        assert.strictEqual(hex, 'e29c93', 'encodeUtf8 should produce correct UTF‑8 byte sequence');

        done();
    });
});