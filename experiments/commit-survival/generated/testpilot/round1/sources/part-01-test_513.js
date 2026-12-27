let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.toByteArray', function(done) {
        const result = node_forge.jsbn.BigInteger.ZERO.toByteArray();
        assert.deepStrictEqual(result, [0]);
        done();
    });
});