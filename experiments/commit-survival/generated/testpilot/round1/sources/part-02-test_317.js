let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[0].digest', function(done) {
        // First digest – convert the ByteStringBuffer to a string
        const digest1 = node_forge.random.pools[0].digest().bytes();
        // Verify it is a non‑empty string
        assert.strictEqual(typeof digest1, 'string');
        assert.ok(digest1.length > 0, 'Digest should not be empty');

        // Second digest – also convert to a string
        const digest2 = node_forge.random.pools[0].digest().bytes();
        // Verify it is also a non‑empty string
        assert.strictEqual(typeof digest2, 'string');
        assert.ok(digest2.length > 0, 'Digest should not be empty');

        // The two digests should differ (very high probability)
        assert.notStrictEqual(digest1, digest2, 'Two consecutive digests should not be identical');

        done();
    });
});