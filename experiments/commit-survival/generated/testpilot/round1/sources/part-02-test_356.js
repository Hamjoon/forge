let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[8].digest', function(done) {
        // Obtain a digest object from pool index 8
        const digestObj = node_forge.random.pools[8].digest();

        // The digest object should expose the typical forge MD API
        assert.ok(digestObj, 'Digest object should be defined');
        assert.strictEqual(typeof digestObj.toHex, 'function', 'Digest should have toHex() method');
        assert.strictEqual(typeof digestObj.getBytes, 'function', 'Digest should have getBytes() method');

        // Convert the digest to hex and verify its format
        const hex = digestObj.toHex();
        assert.strictEqual(typeof hex, 'string', 'Hex representation should be a string');
        // SHA‑256 produces 256 bits = 64 hex characters
        assert.strictEqual(hex.length, 64, 'Hex string should be 64 characters long');

        // Also verify the raw byte length (32 bytes for SHA‑256)
        const bytes = digestObj.getBytes();
        assert.strictEqual(typeof bytes, 'string', 'Raw bytes should be a string');
        assert.strictEqual(bytes.length, 32, 'Byte string should be 32 characters long');

        done();
    });
});