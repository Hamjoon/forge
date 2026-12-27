let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[21].digest', function(done) {
        const pool = node_forge.random.pools[21];
        // Verify the pool exists
        assert(pool, 'Pool 21 should exist');

        // Compute two digests in a row without adding any new entropy
        const digest1 = pool.digest();
        const digest2 = pool.digest();

        // The digest should be a forge buffer with a length() method
        assert(digest1 && typeof digest1.length === 'function', 'Digest should be a forge buffer');
        assert(digest2 && typeof digest2.length === 'function', 'Digest should be a forge buffer');

        // SHA‑256 produces a 32‑byte (256‑bit) output
        assert.strictEqual(digest1.length(), 32, 'Digest length should be 32 bytes');
        assert.strictEqual(digest2.length(), 32, 'Digest length should be 32 bytes');

        // Repeated calls without reseeding must yield the same result
        assert.strictEqual(digest1.bytes(), digest2.bytes(), 'Digest should be deterministic between calls');

        done();
    });
});