let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[2].digest', function(done) {
        try {
            // Obtain a digest from the third entropy pool (index 2)
            const digest1 = node_forge.random.pools[2].digest();

            // The digest should be a Forge message-digest object
            assert.ok(digest1, 'Digest object should be truthy');
            assert.equal(typeof digest1.toHex, 'function', 'Digest should have a toHex method');

            // Convert to hex and verify length (SHA‑256 => 64 hex chars)
            const hex1 = digest1.toHex();
            assert.equal(typeof hex1, 'string', 'Hex representation should be a string');
            assert.equal(hex1.length, 64, 'SHA‑256 hex string should be 64 characters long');

            // Calling digest again without adding new entropy should give the same result
            const digest2 = node_forge.random.pools[2].digest();
            const hex2 = digest2.toHex();
            assert.equal(hex2, hex1, 'Digest should be deterministic when no new entropy is added');

            done();
        } catch (err) {
            done(err);
        }
    });
});