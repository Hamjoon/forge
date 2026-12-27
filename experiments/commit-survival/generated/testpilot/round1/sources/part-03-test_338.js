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

        // Call the digest method
        const digest = pool.digest();

        // The digest should be a binary string (forge uses binary strings)
        assert.strictEqual(typeof digest, 'string', 'digest should be a string');

        // SHA‑1 (used internally) produces a 20‑byte output
        assert.strictEqual(digest.length, 20, 'SHA‑1 digest should be 20 bytes');

        // Convert to hex and verify the length (40 hex characters)
        const hex = node_forge.util.bytesToHex(digest);
        assert.strictEqual(hex.length, 40, 'hex representation should be 40 characters');

        done();
    });
});