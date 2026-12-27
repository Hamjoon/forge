let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[13].update', function(done) {
        // Grab the 13th entropy pool
        const pool = node_forge.random.pools[13];

        // Capture the initial state (no length change)
        const initialMd = pool.update('', null);
        const initialMessageLength = initialMd.messageLength;
        const initialFullMessageLength = initialMd.fullMessageLength.slice();

        // Test string containing a non‑ASCII character
        const testStr = 'é';
        // Expected byte length after UTF‑8 encoding
        const encoded = node_forge.util.encodeUtf8(testStr);
        const expectedLen = encoded.length; // should be 2 for 'é'

        // Perform the update with explicit UTF‑8 encoding
        const mdAfter = pool.update(testStr, 'utf8');

        // Verify that the message length was increased by the encoded byte count
        assert.strictEqual(
            mdAfter.messageLength,
            initialMessageLength + expectedLen,
            'messageLength should increase by the UTF‑8 encoded byte length'
        );

        // Verify that the low word of the 64‑bit fullMessageLength was updated correctly
        const lowIndex = mdAfter.fullMessageLength.length - 1;
        const expectedLow = (initialFullMessageLength[lowIndex] + expectedLen) >>> 0;
        assert.strictEqual(
            mdAfter.fullMessageLength[lowIndex],
            expectedLow,
            'fullMessageLength low word should reflect the added length'
        );

        done();
    });
});