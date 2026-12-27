let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[5].digest', function(done) {
        // Obtain the digest from the 6th entropy pool (index 5)
        const digest = node_forge.random.pools[5].digest();

        // The digest should be a ByteString (treated as a string in JS)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string/ByteString');

        // The raw digest length should be 32 bytes (256 bits) for SHA‑256
        assert.strictEqual(digest.length, 32, 'Digest length should be 32 bytes');

        // The digest should expose a toHex() method that returns a hex string of length 64
        assert.strictEqual(typeof digest.toHex, 'function', 'Digest should have a toHex method');
        const hex = digest.toHex();
        assert.strictEqual(hex.length, 64, 'Hex representation should be 64 characters');

        done();
    });
});