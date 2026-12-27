let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[15].digest', function(done) {
        // Retrieve the 16th entropy pool (index 15)
        const pool = node_forge.random.pools[15];
        // Verify the pool exists
        assert(pool, 'Pool at index 15 should exist');
        // Compute the digest of the pool
        const digest = pool.digest();
        // The digest should be a non‑empty binary string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert(digest.length > 0, 'Digest should not be empty');
        done();
    });
});