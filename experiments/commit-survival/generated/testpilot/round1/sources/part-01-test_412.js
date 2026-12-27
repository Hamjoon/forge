let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[21].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[21];
        assert(pool, 'Pool at index 21 should exist');

        // Call digest() on the pool
        const md = pool.digest();
        // The returned object should expose the typical MessageDigest API
        assert(md && typeof md === 'object', 'digest() should return an object');
        assert.strictEqual(typeof md.toHex, 'function', 'Returned object should have a toHex() method');

        // Convert the digest to a hex string
        const hex = md.toHex();

        // Verify the hex string format
        assert.strictEqual(typeof hex, 'string', 'toHex() should return a string');
        assert.ok(/^[0-9a-f]+$/.test(hex), 'Hex string should contain only lowercase hex characters');
        assert.ok(hex.length % 2 === 0, 'Hex string length should be even');
        // SHA‑256 (the default for the pool) yields 32 bytes → 64 hex chars,
        // but we only assert a reasonable minimum to stay robust across versions.
        assert.ok(hex.length >= 32, 'Hex string should be at least 16 bytes (32 hex chars)');

        done();
    });
});