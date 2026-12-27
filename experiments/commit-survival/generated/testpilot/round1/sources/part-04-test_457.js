let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[30].digest', function(done) {
        // Ensure the pool at index 30 exists
        const pool = node_forge.random.pools[30];
        assert(pool, 'Expected pool at index 30 to exist');

        // Call digest twice and verify the results
        const digest1 = pool.digest();
        const digest2 = pool.digest();

        // The digest should be a non‑empty string
        assert.strictEqual(typeof digest1, 'string', 'Digest should be a string');
        assert.ok(digest1.length > 0, 'Digest should not be empty');

        // Two successive digests are expected to differ (entropy changes)
        assert.notStrictEqual(digest1, digest2, 'Two successive digests should differ');

        done();
    });
});