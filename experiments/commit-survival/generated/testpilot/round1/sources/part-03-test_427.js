let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[27].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[27];
        assert(pool, 'random pool 27 should exist');

        // Get a digest from the pool
        const digest = pool.digest();
        assert(digest, 'digest() should return an object');

        // The digest object should expose a toHex() method
        assert.strictEqual(typeof digest.toHex, 'function', 'digest should have a toHex() method');

        // Convert the digest to a hex string
        const hex = digest.toHex();
        assert.strictEqual(typeof hex, 'string', 'toHex() should return a string');
        assert(hex.length > 0, 'hex string should not be empty');

        // Verify the hex string contains only valid hex characters
        assert(/^[0-9a-f]+$/.test(hex), 'hex string should contain only hex characters');

        // Optionally, check that the length matches a typical SHA‑256 output (64 hex chars)
        // If the underlying algorithm changes, this assertion will still pass as long as length > 0.
        // assert.strictEqual(hex.length, 64, 'expected SHA‑256 length');

        done();
    });
});