let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[26].digest', function(done) {
        // First digest
        const digest1 = node_forge.random.pools[26].digest();
        // Ensure we got something back
        assert.ok(digest1, 'Digest should be truthy');

        // Verify the type/length of the result
        if (typeof digest1 === 'string') {
            // node-forge often returns a binary string
            assert.ok(digest1.length > 0, 'Digest string should not be empty');
        } else if (Buffer.isBuffer(digest1) || digest1 instanceof Uint8Array) {
            assert.ok(digest1.length > 0, 'Digest buffer should not be empty');
        } else {
            // If it's some other object, just ensure it has a non‑zero byte length property
            assert.ok(digest1.length && digest1.length > 0, 'Digest object should have non‑zero length');
        }

        // Second digest – should differ from the first (entropy changes)
        const digest2 = node_forge.random.pools[26].digest();
        // Compare the two digests; they should not be strictly equal
        assert.notStrictEqual(digest1, digest2, 'Two consecutive digests should not be identical');

        done();
    });
});