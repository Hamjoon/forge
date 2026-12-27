let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.shortValue', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const result = zero.shortValue();
        assert.strictEqual(result, 0);
        done();
    });
});