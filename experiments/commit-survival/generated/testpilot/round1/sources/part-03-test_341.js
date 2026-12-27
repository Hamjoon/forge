let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[11].digest', function(done) {
        // Verify that the random pools array exists
        assert.ok(Array.isArray(node_forge.random.pools), 'random.pools should be an array');

        // Grab the 12th pool (index 11) and ensure it has a digest method
        const pool = node_forge.random.pools[11];
        assert.ok(pool && typeof pool.digest === 'function', 'pool[11] should have a digest function');

        // Call the digest method – it may return a Buffer (Node) or a binary string (Forge)
        const rawDigest = pool.digest();

        // Normalise the result to a binary string that Forge utilities can work with
        let digest;
        if (typeof rawDigest === 'string') {
            // Already a binary string
            digest = rawDigest;
        } else if (typeof Buffer !== 'undefined' && Buffer.isBuffer(rawDigest)) {
            // Node Buffer – convert to a binary string
            digest = rawDigest.toString('binary');
        } else {
            // Fallback – try to coerce using Forge's buffer utilities
            // (this path is unlikely but covers edge‑cases)
            const buf = node_forge.util.createBuffer(rawDigest);
            digest = buf.getBytes();
        }

        // The digest should now be a binary string
        assert.strictEqual(typeof digest, 'string', 'digest should be a string after conversion');

        // SHA‑1 (used internally) produces a 20‑byte output
        assert.strictEqual(digest.length, 20, 'SHA‑1 digest should be 20 bytes');

        // Convert to hex and verify the length (40 hex characters)
        const hex = node_forge.util.bytesToHex(digest);
        assert.strictEqual(hex.length, 40, 'hex representation should be 40 characters');

        done();
    });
});