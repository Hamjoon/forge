let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[6].digest', function(done) {
        // The 7th entropy pool (index 6) is initially empty.
        // Its digest should be the MD5 hash of an empty string.
        const digestBytes = node_forge.random.pools[6].digest();
        const hex = node_forge.util.bytesToHex(digestBytes);
        // MD5("") in hex
        const expected = 'd41d8cd98f00b204e9800998ecf8427e';
        assert.strictEqual(hex, expected, 'Digest of empty pool does not match expected MD5');
        done();
    });
});