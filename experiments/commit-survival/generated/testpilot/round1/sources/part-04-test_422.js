let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.random.pools[22].digest', function (done) {
        // Access the specific entropy pool
        const pool = node_forge.random.pools[22];

        // Verify the pool exists
        assert(pool, 'Expected pool at index 22 to exist');

        // Compute the digest – newer versions of node‑forge return a
        // ByteStringBuffer object instead of a raw string, so we need to
        // normalise it to a binary string.
        const rawDigest = pool.digest();

        // Normalise to a binary string
        let digest;
        if (typeof rawDigest === 'string') {
            // Old behaviour – already a binary string
            digest = rawDigest;
        } else if (typeof rawDigest.getBytes === 'function') {
            // ByteStringBuffer – use getBytes()
            digest = rawDigest.getBytes();
        } else if (typeof rawDigest.toString === 'function') {
            // Fallback – some objects implement toString() returning the binary data
            digest = rawDigest.toString();
        } else {
            throw new Error('Unable to convert digest to a binary string');
        }

        // The digest should now be a binary string (not a Buffer or object)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');

        // SHA‑1 produces 20 bytes; node-forge returns a binary string of that length
        assert.strictEqual(digest.length, 20, 'Digest length should be 20 bytes');

        done();
    });
});