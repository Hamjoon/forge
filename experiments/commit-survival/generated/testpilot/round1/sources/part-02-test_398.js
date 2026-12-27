let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[16].digest', function(done) {
        // Obtain a digest object from the 17th entropy pool (index 16)
        const digest = node_forge.random.pools[16].digest();

        // The digest should expose a toHex() method that returns a hex string
        const hex = digest.toHex();
        assert.strictEqual(typeof hex, 'string', 'Digest hex should be a string');
        // Ensure the string contains only hex characters
        assert.match(hex, /^[0-9a-f]+$/i, 'Digest hex should contain only hex characters');
        // SHA‑256 (the default for the pool) yields 256 bits = 64 hex characters
        assert.strictEqual(hex.length, 64, 'Digest hex length should be 64 characters');

        // The digest should also expose a getBytes() method returning raw bytes
        const bytes = digest.getBytes();
        // 256 bits = 32 bytes
        assert.strictEqual(bytes.length, 32, 'Digest byte length should be 32 bytes');

        done();
    });
});