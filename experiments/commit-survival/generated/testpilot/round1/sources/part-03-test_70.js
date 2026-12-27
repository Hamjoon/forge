let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.util.hexToBytes', function(done) {
        // Test a known conversion: "Hello world!" -> hex -> bytes -> hex
        const originalHex = '48656c6c6f20776f726c6421'; // "Hello world!"
        const bytes = node_forge.util.hexToBytes(originalHex);
        // The byte string should have half the length of the hex string
        assert.strictEqual(bytes.length, originalHex.length / 2);
        // Convert back to hex and compare (forge returns lower‑case hex)
        const roundTripHex = node_forge.util.bytesToHex(bytes);
        assert.strictEqual(roundTripHex, originalHex.toLowerCase());

        // Additional sanity check with a shorter, well‑known value
        const helloHex = '48656c6c6f'; // "Hello"
        const helloBytes = node_forge.util.hexToBytes(helloHex);
        assert.strictEqual(helloBytes, 'Hello');

        done();
    });
});