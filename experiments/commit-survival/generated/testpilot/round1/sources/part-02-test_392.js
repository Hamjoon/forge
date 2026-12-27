let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[16].digest', function(done) {
        // Verify that the 17th entropy pool exists
        const pool = node_forge.random.pools[16];
        assert(pool, 'Expected random pool at index 16 to exist');

        // Obtain a message‑digest instance from the pool
        const md = pool.digest();
        // The digest object should expose the standard forge MD API
        assert.strictEqual(typeof md.update, 'function', 'md.update should be a function');
        assert.strictEqual(typeof md.digest, 'function', 'md.digest should be a function');

        // Compute the digest of an empty input (the default state)
        const digest = md.digest();

        // The digest should be a forge ByteBuffer with a toHex method
        assert(digest && typeof digest.toHex === 'function', 'Digest should be a ByteBuffer with toHex');

        // Convert to a hex string and verify its length (SHA‑256 => 64 hex chars)
        const hex = digest.toHex();
        assert.strictEqual(hex.length, 64, 'SHA‑256 hex digest should be 64 characters long');

        done();
    });
});