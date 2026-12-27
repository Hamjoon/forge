let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.abs', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const absZero = zero.abs();

        // ZERO.abs() should return the same instance
        assert.strictEqual(absZero, zero, 'ZERO.abs() should return the same instance');

        // The value should still be zero
        assert.strictEqual(absZero.compareTo(zero), 0, 'ZERO.abs() should be equal to ZERO');

        done();
    });
});