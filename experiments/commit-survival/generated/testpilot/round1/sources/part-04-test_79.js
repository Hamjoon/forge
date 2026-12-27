let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.bytesToHex', function(done) {
        // Simple known conversion
        const bytes = "\x00\xff\x10\xab\xcd\xef";
        const expectedHex = "00ff10abcdef";
        const actualHex = node_forge.util.bytesToHex(bytes);
        assert.strictEqual(actualHex, expectedHex, 'bytesToHex should convert bytes to correct hex string');

        // Round‑trip test: hex -> bytes -> hex
        const hex = "deadbeefcafebabe";
        const roundTripBytes = node_forge.util.hexToBytes(hex);
        const roundTripHex = node_forge.util.bytesToHex(roundTripBytes);
        assert.strictEqual(roundTripHex, hex, 'bytesToHex should be the inverse of hexToBytes');

        // Empty input should yield empty string
        assert.strictEqual(node_forge.util.bytesToHex(''), '', 'Empty byte string should return empty hex string');

        done();
    });
});