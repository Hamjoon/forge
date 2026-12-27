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

        // The pool uses SHA‑256 (Fortuna’s default), which produces a 32‑byte output
        const EXPECTED_LENGTH = 32; // SHA‑256 output size in bytes
        assert.strictEqual(
            bytes.length,
            EXPECTED_LENGTH,
            `digest length should be exactly ${EXPECTED_LENGTH} bytes (SHA‑256 output size)`
        );

        done();
    });
});