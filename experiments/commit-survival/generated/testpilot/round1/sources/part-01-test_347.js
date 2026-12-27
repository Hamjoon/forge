let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[9].digest', function(done) {
        // Obtain the digest from the 10th entropy pool (index 9)
        const digestBuffer = node_forge.random.pools[9].digest();

        // The digest should be a forge ByteStringBuffer of length 32 bytes (256 bits)
        assert.strictEqual(digestBuffer.length(), 32, 'Digest length should be 32 bytes');

        // When the pool has not received any entropy, its internal state is empty.
        // The SHA‑256 of an empty string is a well‑known constant.
        const expectedHex = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        assert.strictEqual(digestBuffer.toHex(), expectedHex, 'Digest of empty pool should match SHA‑256 of empty input');

        done();
    });
});