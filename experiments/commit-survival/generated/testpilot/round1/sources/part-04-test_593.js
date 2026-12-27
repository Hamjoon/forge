let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.isProbablePrime', function(done) {
        // Obtain the constant ZERO from the jsbn implementation
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // isProbablePrime should return false for zero regardless of the certainty parameter
        const result = zero.isProbablePrime(10);
        assert.strictEqual(result, false, 'ZERO should not be considered a probable prime');
        done();
    });
});