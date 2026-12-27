let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[12].digest', function(done) {
        // Obtain the digest object from the 13th entropy pool (index 12)
        const digestObj = node_forge.random.pools[12].digest();

        // The digest object should exist and expose the typical Forge MD API
        assert.ok(digestObj, 'Digest object should be truthy');
        assert.equal(typeof digestObj.toHex, 'function', 'Digest should have a toHex() method');
        assert.equal(typeof digestObj.getBytes, 'function', 'Digest should have a getBytes() method');

        // Convert the digest to a hex string and perform basic sanity checks
        const hex = digestObj.toHex();

        // It should be a non‑empty string consisting only of hex characters
        assert.ok(typeof hex === 'string' && hex.length > 0, 'Hex output should be a non‑empty string');
        assert.match(hex, /^[0-9a-f]+$/i, 'Hex output should contain only hexadecimal characters');

        // The length of the hex string depends on the underlying hash algorithm.
        // For Forge's default pool digest (SHA‑256) we expect 64 hex characters.
        // If the implementation changes, we only assert that the length is even.
        assert.equal(hex.length % 2, 0, 'Hex string length should be even');

        done();
    });
});