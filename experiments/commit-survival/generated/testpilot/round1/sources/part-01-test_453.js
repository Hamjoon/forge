let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.random.pools[29].digest', function (done) {
        // Access the specific entropy pool
        const pool = node_forge.random.pools[29];

        // Verify the pool exists
        assert(pool, 'Pool 29 should exist');

        // Compute the digest – it may be a string, Buffer, or a Forge ByteBuffer
        const rawDigest = pool.digest();

        // Normalise the digest to a binary string for the assertions
        let digest;
        if (typeof rawDigest === 'string') {
            digest = rawDigest;
        } else if (Buffer.isBuffer(rawDigest)) {
            // Buffer → binary string
            digest = rawDigest.toString('binary');
        } else if (rawDigest && typeof rawDigest === 'object' && typeof rawDigest.getBytes === 'function') {
            // Forge ByteBuffer → binary string
            digest = rawDigest.getBytes();
        } else {
            // Fallback – try to coerce to string
            digest = String(rawDigest);
        }

        // The digest should now be a binary string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');

        // Expected length: SHA‑1 (20 bytes) or MD5 (16 bytes) depending on implementation
        const validLengths = [16, 20];
        assert.ok(
            validLengths.includes(digest.length),
            `Digest length should be one of ${validLengths.join(', ')}, got ${digest.length}`
        );

        done();
    });
});