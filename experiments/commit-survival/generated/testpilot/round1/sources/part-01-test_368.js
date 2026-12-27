let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[13].digest', function(done) {
        // Grab the 14th pool (index 13) – this pool uses SHA‑256 internally.
        const pool = node_forge.random.pools[13];
        // Ensure the pool object exists.
        assert.ok(pool, 'random pool 13 should exist');

        // First digest – should be a ByteStringBuffer.
        const firstDigest = pool.digest();
        // The digest should be an instance of forge's ByteStringBuffer.
        assert.ok(firstDigest instanceof node_forge.util.ByteStringBuffer,
                  'digest should be a ByteStringBuffer');

        // SHA‑256 produces 32 bytes (256 bits). Verify length.
        assert.strictEqual(firstDigest.length(), 32,
            'SHA‑256 digest length should be 32 bytes');

        // The hex representation should be 64 characters.
        const hex = firstDigest.toHex();
        assert.strictEqual(hex.length, 64,
            'hex string of SHA‑256 digest should be 64 characters');

        // Calling digest again without any state change should give the same result.
        const secondDigest = pool.digest();
        assert.strictEqual(firstDigest.getBytes(), secondDigest.getBytes(),
            'consecutive digests without state change should be identical');

        // Introduce some entropy to the pool and ensure the digest changes.
        // collectEntropy expects a number of bytes; we add a single byte of entropy.
        pool.collectEntropy(1);
        const afterEntropyDigest = pool.digest();
        // The new digest should differ from the previous one.
        assert.notStrictEqual(firstDigest.getBytes(), afterEntropyDigest.getBytes(),
            'digest should change after adding entropy');

        done();
    });
});