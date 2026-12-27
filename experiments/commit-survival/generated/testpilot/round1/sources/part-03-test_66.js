let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.util.hexToBytes', function(done) {
        // Simple known conversion
        const hex = 'deadbeef012345';
        const expectedBytes = String.fromCharCode(
            0xde, 0xad, 0xbe, 0xef, 0x01, 0x23, 0x45
        );
        const bytes = node_forge.util.hexToBytes(hex);
        // Verify the binary string matches the expected bytes
        assert.strictEqual(bytes, expectedBytes, 'hexToBytes should produce correct binary string');

        // Verify round‑trip conversion using bytesToHex
        const roundTripHex = node_forge.util.bytesToHex(bytes);
        assert.strictEqual(roundTripHex, hex, 'bytesToHex should return the original hex string');

        // Edge case: empty string
        const emptyHex = '';
        const emptyBytes = node_forge.util.hexToBytes(emptyHex);
        assert.strictEqual(emptyBytes, '', 'hexToBytes of empty string should be empty');

        done();
    });
});