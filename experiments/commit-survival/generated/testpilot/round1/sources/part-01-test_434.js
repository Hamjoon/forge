let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.random.pools[25].digest', function (done) {
        // Grab the 26th entropy pool (index 25)
        const pool = forge.random.pools[25];
        // Verify the pool object exists
        assert(pool, 'Expected pool at index 25 to exist');

        // Call the digest method – it may return a string or a ByteBuffer‑like object
        const rawDigest = pool.digest();

        // Normalise the result to a binary string
        let digest;
        if (typeof rawDigest === 'string') {
            // Newer versions may already return a string
            digest = rawDigest;
        } else if (rawDigest && typeof rawDigest.getBytes === 'function') {
            // Older versions return a ByteBuffer with getBytes()
            digest = rawDigest.getBytes();
        } else if (rawDigest && typeof rawDigest.bytes === 'function') {
            // Some forks expose a bytes() helper
            digest = rawDigest.bytes();
        } else if (rawDigest && typeof rawDigest.toString === 'function') {
            // Fallback – try to coerce to a string
            digest = rawDigest.toString();
        } else {
            // If we cannot coerce, fail the test early
            assert.fail('Digest returned an unexpected type');
        }

        // The digest should now be a binary string of length 16 bytes (MD5 output)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert.strictEqual(digest.length, 16, 'Digest should be 16 bytes long');

        // Ensure the digest is not an empty string
        assert.notStrictEqual(digest, '', 'Digest should not be empty');

        done();
    });
});