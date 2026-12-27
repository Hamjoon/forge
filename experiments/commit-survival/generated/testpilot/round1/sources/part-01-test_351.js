let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[9].digest', function(done) {
        // Obtain the digest from the 10th entropy pool (index 9)
        const digest = node_forge.random.pools[9].digest();

        // The digest should be a forge ByteBuffer (or similar) with a toHex method
        assert.ok(digest, 'Digest should be truthy');
        assert.strictEqual(typeof digest.toHex, 'function', 'Digest should have a toHex method');

        // Convert to hex and perform basic sanity checks
        const hex = digest.toHex();
        assert.strictEqual(typeof hex, 'string', 'Hex representation should be a string');
        // SHA‑256 produces 256 bits = 64 hex characters
        assert.strictEqual(hex.length, 64, 'Hex string should be 64 characters long');
        // Ensure it contains only valid hex characters
        assert.match(hex, /^[0-9a-f]+$/i, 'Hex string should contain only hex characters');

        done();
    });
});