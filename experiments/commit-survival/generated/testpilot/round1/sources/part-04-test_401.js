let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[18].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[18];
        assert(pool, 'Expected random pool at index 18 to exist');

        // Get the digest object from the pool
        const digest = pool.digest();
        // The digest should expose the typical forge MD API
        assert.strictEqual(typeof digest.getBytes, 'function', 'digest should have getBytes()');
        assert.strictEqual(typeof digest.toHex, 'function', 'digest should have toHex()');

        // Retrieve the raw bytes and hex representation
        const bytes = digest.getBytes();
        const hex = digest.toHex();

        // The default digest for random pools is SHA‑256, which yields 32 bytes / 64 hex chars
        assert.strictEqual(bytes.length, 32, 'SHA‑256 digest should be 32 bytes long');
        assert.strictEqual(hex.length, 64, 'SHA‑256 hex digest should be 64 characters long');

        // Verify that the hex string contains only valid hex characters
        assert(/^[0-9a-f]+$/.test(hex), 'Hex digest should contain only hex characters');

        done();
    });
});