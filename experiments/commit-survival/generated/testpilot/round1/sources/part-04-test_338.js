let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[6].digest', function(done) {
        // The 7th entropy pool (index 6) is initially empty.
        // Its digest should be the SHA‑256 hash of an empty string
        // (node‑forge uses SHA‑256 for its entropy pools).
        const digestBytes = node_forge.random.pools[6].digest();
        const hex = node_forge.util.bytesToHex(digestBytes);
        // SHA‑256("") in hex
        const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        assert.strictEqual(hex, expected, 'Digest of empty pool does not match expected SHA‑256');
        done();
    });
});