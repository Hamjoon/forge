let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.isEven', function(done) {
        const result = node_forge.jsbn.BigInteger.ZERO.isEven();
        assert.strictEqual(result, true);
        done();
    });
});