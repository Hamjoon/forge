let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.intValue', function(done) {
        const result = node_forge.jsbn.BigInteger.ZERO.intValue();
        assert.strictEqual(result, 0);
        done();
    });
});