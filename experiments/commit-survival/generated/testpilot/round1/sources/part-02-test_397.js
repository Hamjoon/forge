let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[16].digest', function(done) {
        // Verify that the 17th entropy pool exists
        const pool = node_forge.random.pools[16];
        assert(pool, 'Expected random pool at index 16 to exist');

        // The pool.digest() method returns a forge ByteBuffer directly
        const digest = pool.digest();

        // The digest should be a forge ByteBuffer with a toHex method
        assert(digest && typeof digest.toHex === 'function',
            'Digest should be a ByteBuffer with toHex');

        // Convert to a hex string and verify its length (SHA‑256 => 64 hex chars)
        const hex = digest.toHex();
        assert.strictEqual(hex.length, 64,
            'SHA‑256 hex digest should be 64 characters long');

        done();
    });
});