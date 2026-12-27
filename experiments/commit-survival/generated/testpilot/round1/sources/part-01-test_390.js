let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[17].digest', function(done) {
        // Ensure the pool at index 17 exists
        const pool = node_forge.random.pools[17];
        assert(pool, 'Expected random pool at index 17 to exist');

        // Call digest() on the pool
        const digest = pool.digest();
        // The digest should be a MessageDigest object with toHex() method
        assert(digest && typeof digest.toHex === 'function', 'Digest should have a toHex method');

        // Convert the digest to a hex string
        const hex = digest.toHex();
        // Verify the result is a string
        assert.strictEqual(typeof hex, 'string', 'Digest hex should be a string');
        // SHA‑256 (the default for the pool) produces 32 bytes = 64 hex characters
        assert.strictEqual(hex.length, 64, 'Digest hex length should be 64 characters for SHA‑256');

        done();
    });
});