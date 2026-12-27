let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[17].digest', function(done) {
        // Access the specific entropy pool
        const pool = node_forge.random.pools[17];
        // Ensure the pool object exists and has a digest method
        assert.ok(pool && typeof pool.digest === 'function', 'Pool 17 should have a digest method');

        // Call digest and verify the result type and length
        const digest1 = pool.digest();
        assert.strictEqual(typeof digest1, 'string', 'Digest should be a string');
        // SHA‑256 produces a 32‑byte (256‑bit) binary string
        assert.strictEqual(digest1.length, 32, 'Digest should be 32 bytes long');

        // Calling digest again without adding new entropy should give the same result
        const digest2 = pool.digest();
        assert.strictEqual(digest2, digest1, 'Digest should be deterministic without new entropy');

        done();
    });
});