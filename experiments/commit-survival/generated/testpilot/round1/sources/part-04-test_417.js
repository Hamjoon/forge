let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[22].digest', function(done) {
        // Access the specific entropy pool
        const pool = node_forge.random.pools[22];
        // Verify the pool exists
        assert(pool, 'Expected pool at index 22 to exist');
        // Compute the digest
        const digest = pool.digest();
        // The digest should be a binary string (not a Buffer or object)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        // SHA‑1 produces 20 bytes; node-forge returns a binary string of that length
        assert.strictEqual(digest.length, 20, 'Digest length should be 20 bytes');
        done();
    });
});