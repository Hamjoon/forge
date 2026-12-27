let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[29].digest', function(done) {
        // Access the specific entropy pool
        const pool = node_forge.random.pools[29];
        // Verify the pool exists
        assert(pool, 'Pool 29 should exist');
        // Compute the digest
        const digest = pool.digest();
        // The digest should be a binary string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        // Expected length: SHA‑1 (20 bytes) or MD5 (16 bytes) depending on implementation
        const validLengths = [16, 20];
        assert.ok(validLengths.includes(digest.length), `Digest length should be one of ${validLengths.join(', ')}`);
        done();
    });
});