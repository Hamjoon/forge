let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[13].digest', function(done) {
        // Grab the 14th entropy pool (index 13)
        const pool = node_forge.random.pools[13];
        // Verify the pool exists
        assert(pool, 'Expected pool at index 13 to exist');

        // Compute the digest – convert the ByteBuffer to a binary string
        const digest = pool.digest().getBytes();

        // The digest should be a binary string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');

        // MD5 digests are 16 bytes long
        assert.strictEqual(digest.length, 16, 'Digest should be 16 bytes long');

        // Re‑computing the digest without modifying the pool should yield the same value
        const digestAgain = pool.digest().getBytes();
        assert.strictEqual(digestAgain, digest, 'Digest should be deterministic for unchanged pool');

        done();
    });
});