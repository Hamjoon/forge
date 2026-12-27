let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.fromInt', function(done) {
        // Grab the constant ZERO instance
        const zero = node_forge.jsbn.BigInteger.ZERO;

        // It should start as zero
        assert.strictEqual(zero.toString(), '0');

        // Use fromInt to set a positive integer
        zero.fromInt(12345);
        assert.strictEqual(zero.toString(), '12345');

        // Use fromInt to set a negative integer
        zero.fromInt(-678);
        assert.strictEqual(zero.toString(), '-678');

        done();
    });
});