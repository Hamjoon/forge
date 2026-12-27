let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.util.inflate', function (done) {
        // Original data to compress and then inflate
        const original = 'The quick brown fox jumps over the lazy dog';

        // Compress the data using forge's deflate (raw mode)
        const compressed = node_forge.util.deflate(original, true);

        // Mock API that mimics the expected inflate interface.
        // It receives a base64 string, decodes it, inflates the bytes,
        // then returns the inflated data again base64‑encoded in the `rval` field.
        const api = {
            // NOTE: node_forge.util.inflate expects the API to expose a **deflate**
            // method (the name is a bit confusing – it actually performs the
            // remote inflate operation).  The mock therefore implements `deflate`.
            deflate: function (b64) {
                const decoded = node_forge.util.decode64(b64);
                // Use forge's raw‑mode inflate to get the original string.
                const inflated = node_forge.util.inflate(decoded, true);
                return { rval: node_forge.util.encode64(inflated) };
            }
        };

        // Call the function under test
        const result = node_forge.util.inflate(api, compressed, true);
        assert.strictEqual(result, original, 'Inflated data should match the original');

        // Verify the null‑handling path: when the API returns {rval: null}
        const apiNull = { deflate: () => ({ rval: null }) };
        const nullResult = node_forge.util.inflate(apiNull, compressed, true);
        assert.strictEqual(nullResult, null, 'Should return null when API returns null rval');

        done();
    });
});