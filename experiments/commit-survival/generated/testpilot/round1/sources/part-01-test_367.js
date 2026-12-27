let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[13].digest', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[13];

        // The pool should expose a digest function
        assert.strictEqual(typeof pool.digest, 'function');

        // First digest – should be a ByteStringBuffer with a 32‑byte SHA‑256 output
        const firstDigest = pool.digest();
        assert.ok(firstDigest, 'Digest should not be null/undefined');
        // forge.util.ByteStringBuffer has a length() method
        assert.strictEqual(typeof firstDigest.length, 'function');
        assert.strictEqual(firstDigest.length(), 32, 'SHA‑256 digest must be 32 bytes');

        // Second digest without any new entropy should be identical
        const secondDigest = pool.digest();
        assert.strictEqual(secondDigest.length(), 32, 'Second digest must also be 32 bytes');
        // Compare the raw byte strings
        assert.strictEqual(firstDigest.getBytes(), secondDigest.getBytes(),
            'Digest should be deterministic when no new entropy is added');

        done();
    });
});