let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[19].digest', function(done) {
        // Obtain the digest object from the 20th entropy pool (index 19)
        const poolDigest = node_forge.random.pools[19].digest();

        // The digest should be a MessageDigest object exposing a getBytes() method
        assert.ok(
            poolDigest && typeof poolDigest.getBytes === 'function',
            'digest should have a getBytes() method'
        );

        // Retrieve the raw bytes of the digest
        const bytes = poolDigest.getBytes();

        // SHA‑1 (the default hash for the pool) produces a 20‑byte output
        assert.strictEqual(
            bytes.length,
            20,
            'digest length should be exactly 20 bytes (SHA‑1 output size)'
        );

        done();
    });
});