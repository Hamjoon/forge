let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.signum', function(done) {
        const sign = node_forge.jsbn.BigInteger.ZERO.signum();
        assert.strictEqual(sign, 0);
        done();
    });
});