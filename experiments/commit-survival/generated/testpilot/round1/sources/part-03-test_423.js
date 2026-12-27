let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[27].digest', function(done) {
        // Verify that the pool at index 27 exists
        const pool = node_forge.random.pools[27];
        assert(pool, 'Pool 27 should exist');

        // Call the digest method and verify its output
        const digest = pool.digest();
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert(digest.length > 0, 'Digest should not be empty');

        // Calling digest again without adding new entropy should be deterministic
        const digest2 = pool.digest();
        assert.strictEqual(digest, digest2, 'Digest should be deterministic without new entropy');

        done();
    });
});