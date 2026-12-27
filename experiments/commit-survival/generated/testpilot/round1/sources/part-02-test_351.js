let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[8].digest', function(done) {
        // Obtain the digest from pool index 8
        const digest = node_forge.random.pools[8].digest();

        // The digest should be a binary string (raw bytes) of length 32 (SHA‑256 output)
        assert.strictEqual(typeof digest, 'string');
        assert.strictEqual(digest.length, 32);

        // SHA‑256 of an empty string is a known constant.
        const expectedHex = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        const expectedBytes = node_forge.util.hexToBytes(expectedHex);

        // Verify that the pool digest matches the expected value for an empty pool.
        assert.strictEqual(digest, expectedBytes);
        done();
    });
});