let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.fromInt', function(done) {
        // Create a mutable BigInteger instance (do NOT use the immutable ZERO constant)
        const zero = new node_forge.jsbn.BigInteger();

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