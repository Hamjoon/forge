let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[4].digest', function(done) {
        // Obtain the digest from the 5th entropy pool (index 4)
        const rawDigest = node_forge.random.pools[4].digest();

        // The digest may be returned as a Buffer, Uint8Array, or binary string.
        // Normalise it to a Buffer for easier testing.
        let digest;
        if (Buffer.isBuffer(rawDigest)) {
            digest = rawDigest;
        } else if (typeof rawDigest === 'string') {
            // binary string (each char is a byte)
            digest = Buffer.from(rawDigest, 'binary');
        } else if (rawDigest instanceof Uint8Array) {
            digest = Buffer.from(rawDigest);
        } else {
            // Fallback – try to coerce using forge's util if available
            try {
                const util = node_forge.util;
                digest = Buffer.from(util.binary.raw(rawDigest), 'binary');
            } catch (e) {
                // If we cannot coerce, fail the test with a clear message
                assert.fail(`Unexpected digest type: ${Object.prototype.toString.call(rawDigest)}`);
            }
        }

        // The digest should be 16 bytes long (MD5 length)
        assert.strictEqual(digest.length, 16, 'Digest should be 16 bytes long');

        // Ensure the digest is repeatable when the pool state hasn't changed
        const rawDigestAgain = node_forge.random.pools[4].digest();
        let digestAgain;
        if (Buffer.isBuffer(rawDigestAgain)) {
            digestAgain = rawDigestAgain;
        } else if (typeof rawDigestAgain === 'string') {
            digestAgain = Buffer.from(rawDigestAgain, 'binary');
        } else if (rawDigestAgain instanceof Uint8Array) {
            digestAgain = Buffer.from(rawDigestAgain);
        } else {
            try {
                const util = node_forge.util;
                digestAgain = Buffer.from(util.binary.raw(rawDigestAgain), 'binary');
            } catch (e) {
                assert.fail(`Unexpected digest type on second call: ${Object.prototype.toString.call(rawDigestAgain)}`);
            }
        }

        // Compare the two digests byte‑by‑byte
        assert.deepStrictEqual(digest, digestAgain, 'Digest should be deterministic for unchanged pool');

        done();
    });
});