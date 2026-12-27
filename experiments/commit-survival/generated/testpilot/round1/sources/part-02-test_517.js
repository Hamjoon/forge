let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.byteValue', function(done) {
        const zeroByte = node_forge.jsbn.BigInteger.ZERO.byteValue();
        assert.strictEqual(zeroByte, 0);
        done();
    });
});