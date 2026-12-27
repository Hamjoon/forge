let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[24].digest', function(done) {
        // Obtain the digest object from the 25th entropy pool (index 24)
        const digestObj = node_forge.random.pools[24].digest();

        // The digest should be a forge message‑digest object
        assert.ok(digestObj, 'Digest object should be truthy');
        // It must expose the typical digest API
        assert.equal(typeof digestObj.toHex, 'function', 'Digest should have toHex()');
        assert.equal(typeof digestObj.getBytes, 'function', 'Digest should have getBytes()');

        // Convert the digest to a hex string
        const hex = digestObj.toHex();

        // The result should be a non‑empty hex string
        assert.ok(hex, 'Hex string should be truthy');
        // It should consist only of hex characters
        assert.match(hex, /^[0-9a-f]+$/i, 'Hex string should contain only hex characters');
        // The default pool digest uses MD5 (128‑bit) → 32 hex characters
        assert.equal(hex.length, 32, 'MD5 digest should be 32 hex characters long');

        done();
    });
});