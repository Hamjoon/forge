let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[19].digest', function(done) {
        // Verify that the pool exists
        const pool = node_forge.random.pools[19];
        assert(pool, 'Pool 19 should exist');

        // Compute the digest
        const digest = pool.digest();

        // The digest should be a binary string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');

        // SHA‑1 produces a 20‑byte output; node-forge returns a binary string of length 20
        assert.strictEqual(digest.length, 20, 'Digest length should be 20 bytes');

        // Calling digest again without adding new entropy should give the same result
        const digest2 = pool.digest();
        assert.strictEqual(digest, digest2, 'Digest should be deterministic without new entropy');

        done();
    });
});