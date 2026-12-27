let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[26].digest', function(done) {
        // Grab the 27th entropy pool (index 26)
        const pool = node_forge.random.pools[26];
        assert(pool, 'Expected pool at index 26 to exist');

        // Compute the digest for the pool
        const md = pool.digest();

        // The digest should expose the typical Forge MD API
        assert.strictEqual(typeof md.toHex, 'function', 'Digest should have a toHex method');
        assert.strictEqual(typeof md.getBytes, 'function', 'Digest should have a getBytes method');

        // Verify the hex representation length (SHA‑256 => 64 hex chars)
        const hex = md.toHex();
        assert.strictEqual(typeof hex, 'string', 'Hex digest should be a string');
        assert.strictEqual(hex.length, 64, 'SHA‑256 hex digest should be 64 characters long');

        // Verify the raw byte length (SHA‑256 => 32 bytes)
        const bytes = md.getBytes();
        assert.strictEqual(typeof bytes, 'string', 'Byte digest should be a string');
        assert.strictEqual(bytes.length, 32, 'SHA‑256 byte digest should be 32 bytes long');

        done();
    });
});