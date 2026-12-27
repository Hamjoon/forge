let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[4].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[4];
        assert(pool, 'Expected random pool at index 4 to exist');

        // Get the digest (a MessageDigest instance)
        const md = pool.digest();
        assert(md, 'Digest should be returned');
        assert.strictEqual(typeof md.toHex, 'function', 'Digest should have toHex() method');
        assert.strictEqual(typeof md.getBytes, 'function', 'Digest should have getBytes() method');

        // Convert to hex and verify format (SHA‑256 => 64 hex chars)
        const hex = md.toHex();
        assert.strictEqual(typeof hex, 'string', 'Hex output should be a string');
        assert.match(hex, /^[0-9a-f]{64}$/i, 'Hex output should be 64 hex characters');

        // Verify the raw byte length (32 bytes for SHA‑256)
        const bytes = md.getBytes();
        assert.strictEqual(bytes.length, 32, 'Digest byte length should be 32');

        done();
    });
});