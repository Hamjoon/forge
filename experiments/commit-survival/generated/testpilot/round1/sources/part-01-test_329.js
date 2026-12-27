let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[5].digest', function(done) {
        // Grab the 6th entropy pool (index 5)
        const pool = node_forge.random.pools[5];
        assert(pool, 'Entropy pool at index 5 should exist');

        // Compute its digest
        const digest = pool.digest();

        // Verify the returned object looks like a forge ByteStringBuffer
        assert.strictEqual(typeof digest.getBytes, 'function', 'Digest should be a ByteStringBuffer');

        // SHA‑256 produces a 32‑byte (256‑bit) output
        assert.strictEqual(digest.length(), 32, 'Digest length should be 32 bytes');

        // When the pool is empty the digest is the SHA‑256 of an empty string
        const expectedHex = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        assert.strictEqual(digest.toHex(), expectedHex, 'Digest of empty pool should match SHA‑256 of empty input');

        done();
    });
});