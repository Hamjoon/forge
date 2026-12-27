let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.bitCount', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const count = zero.bitCount();
        assert.strictEqual(count, 0);
        done();
    });
});