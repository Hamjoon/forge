let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.toByteArray', function(done) {
        // Obtain the byte array representation of the zero BigInteger
        const byteArray = node_forge.jsbn.BigInteger.ZERO.toByteArray();
        // For zero, the expected byte array is a single zero byte
        const expected = [0];
        // Verify that the result matches the expectation
        assert.deepStrictEqual(byteArray, expected);
        done();
    });
});