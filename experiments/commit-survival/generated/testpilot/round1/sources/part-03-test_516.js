let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.subtract', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        // Create a positive BigInteger
        const a = new BigInteger('12345678901234567890');
        // Subtract from ZERO, which should yield the negated value
        const result = BigInteger.ZERO.subtract(a);
        // Verify the result string representation is the expected negative number
        assert.strictEqual(result.toString(), '-12345678901234567890');
        done();
    });
});