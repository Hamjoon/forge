let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.bitLength', function(done) {
        const bitLen = node_forge.jsbn.BigInteger.ZERO.bitLength();
        assert.strictEqual(bitLen, 0);
        done();
    });
});