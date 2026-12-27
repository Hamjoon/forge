let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[20].digest', function(done) {
        // Obtain the digest object from the 21st entropy pool (index 20)
        const digest = node_forge.random.pools[20].digest();

        // The digest should be a forge MessageDigest (ByteStringBuffer) object
        assert.ok(digest, 'Digest object should be truthy');

        // It must expose the toHex and getBytes methods
        assert.equal(typeof digest.toHex, 'function', 'digest.toHex should be a function');
        assert.equal(typeof digest.getBytes, 'function', 'digest.getBytes should be a function');

        // Convert to hex and verify the length matches SHA‑256 output (64 hex chars)
        const hex = digest.toHex();
        assert.equal(hex.length, 64, 'Hex string length should be 64 characters (SHA‑256)');

        // Convert to raw bytes and verify the length matches SHA‑256 output (32 bytes)
        const bytes = digest.getBytes();
        assert.equal(bytes.length, 32, 'Byte string length should be 32 bytes (SHA‑256)');

        done();
    });
});