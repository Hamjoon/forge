let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[22].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[22];
        assert(pool, 'Expected random pool at index 22 to exist');

        // Get the digest object from the pool
        const md = pool.digest();
        // The digest should expose a toHex method
        assert(typeof md.toHex === 'function', 'Digest object should have a toHex method');

        // Convert the digest to a hex string
        const hex = md.toHex();

        // Verify the hex string format (lower‑case hex characters)
        assert(/^([0-9a-f]{2})+$/.test(hex), 'Digest hex string should contain only hex characters');

        // SHA‑256 produces 256 bits = 64 hex characters
        assert.strictEqual(hex.length, 64, 'SHA‑256 digest should be 64 hex characters long');

        done();
    });
});