let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[2].digest', function(done) {
        // Grab the third entropy pool (index 2)
        const pool = node_forge.random.pools[2];

        // Compute two digests without adding any new entropy
        const digest1 = pool.digest();
        const digest2 = pool.digest();

        // The digest should be a ByteStringBuffer containing 32 bytes (SHA‑256 output)
        assert.strictEqual(digest1.bytes().length, 32, 'Digest length should be 32 bytes');
        assert.strictEqual(digest2.bytes().length, 32, 'Digest length should be 32 bytes');

        // Repeated calls without new entropy must produce the same result
        assert.strictEqual(digest1.bytes(), digest2.bytes(), 'Digest should be deterministic without new entropy');

        done();
    });
});