let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[31].digest', function(done) {
        // Obtain the digest object from the 32nd entropy pool
        const digest = node_forge.random.pools[31].digest();

        // Basic sanity checks
        assert.ok(digest, 'Digest object should be truthy');
        assert.equal(typeof digest.toHex, 'function', 'Digest should have a toHex method');

        // Verify the hex representation (SHA‑256 => 64 hex chars)
        const hex = digest.toHex();
        assert.equal(typeof hex, 'string', 'Hex output should be a string');
        assert.equal(hex.length, 64, 'SHA‑256 hex string should be 64 characters long');

        // Verify the raw byte representation (SHA‑256 => 32 bytes)
        const bytes = digest.getBytes();
        assert.equal(typeof bytes, 'string', 'Bytes output should be a string');
        assert.equal(bytes.length, 32, 'SHA‑256 raw output should be 32 bytes long');

        done();
    });
});