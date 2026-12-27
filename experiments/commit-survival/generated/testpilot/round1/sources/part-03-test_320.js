let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[7].digest', function(done) {
        // Grab the 8th entropy pool (index 7)
        const pool = node_forge.random.pools[7];

        // Ensure the pool object exists and has a digest method
        assert.ok(pool, 'Pool should exist');
        assert.strictEqual(typeof pool.digest, 'function', 'Pool should have a digest method');

        // Compute the digest
        const digest1 = pool.digest();

        // The digest should be a forge ByteStringBuffer
        assert.ok(digest1 && typeof digest1.getBytes === 'function',
            'Digest should be a forge ByteStringBuffer');

        // The SHA‑256 digest length must be 32 bytes
        const bytes1 = digest1.getBytes();
        assert.strictEqual(bytes1.length, 32, 'SHA‑256 digest length should be 32 bytes');

        // Calling digest again without adding new entropy should give the same result
        const digest2 = pool.digest();
        const bytes2 = digest2.getBytes();
        assert.strictEqual(bytes2, bytes1, 'Digest should be deterministic without new entropy');

        done();
    });
});