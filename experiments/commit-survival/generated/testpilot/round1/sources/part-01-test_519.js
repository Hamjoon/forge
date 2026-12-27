let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.bitCount', function(done) {
        // The bitCount of zero should be 0 (no bits set)
        const count = node_forge.jsbn.BigInteger.ZERO.bitCount();
        assert.strictEqual(count, 0);
        done();
    });
});