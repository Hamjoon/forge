let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.random.pools[17].digest', function (done) {
        // Access the specific entropy pool
        const pool = node_forge.random.pools[17];

        // Ensure the pool object exists and has a digest method
        assert.ok(pool && typeof pool.digest === 'function',
            'Pool 17 should have a digest method');

        // Call digest – newer versions of node‑forge return a ByteStringBuffer
        // object, so we need to extract the raw string via getBytes().
        const rawDigest1 = pool.digest();
        const digest1 = (typeof rawDigest1 === 'string')
            ? rawDigest1
            : (typeof rawDigest1.getBytes === 'function')
                ? rawDigest1.getBytes()
                : String(rawDigest1);

        // Verify the result type and length
        assert.strictEqual(typeof digest1, 'string', 'Digest should be a string');
        // SHA‑256 produces a 32‑byte (256‑bit) binary string
        assert.strictEqual(digest1.length, 32, 'Digest should be 32 bytes long');

        // Calling digest again without adding new entropy should give the same result
        const rawDigest2 = pool.digest();
        const digest2 = (typeof rawDigest2 === 'string')
            ? rawDigest2
            : (typeof rawDigest2.getBytes === 'function')
                ? rawDigest2.getBytes()
                : String(rawDigest2);

        assert.strictEqual(digest2, digest1, 'Digest should be deterministic without new entropy');

        done();
    });
});