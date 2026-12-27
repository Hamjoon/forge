let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.squareTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Create a destination BigInteger (initially zero)
        const r = new BigInteger();

        // Square zero into r
        zero.squareTo(r);

        // The result should still be zero
        assert.strictEqual(r.toString(), "0");

        done();
    });
});