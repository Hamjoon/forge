let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[12].digest', function(done) {
        // Verify that the pool at index 12 exists
        const pool = node_forge.random.pools[12];
        assert(pool, 'Expected random pool at index 12 to exist');

        // Call the digest method
        const digest = pool.digest();

        // The digest should be a binary string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');

        // The digest produced by Forge's pool is a SHA‑1 hash (20 bytes)
        assert.strictEqual(digest.length, 20, 'Digest length should be 20 bytes');

        done();
    });
});