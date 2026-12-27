let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.byteValue', function(done) {
        // Retrieve the byte value of the zero BigInteger
        const byteVal = node_forge.jsbn.BigInteger.ZERO.byteValue();
        // Verify that the byte value is 0
        assert.strictEqual(byteVal, 0);
        done();
    });
});