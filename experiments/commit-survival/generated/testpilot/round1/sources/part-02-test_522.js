let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.shiftLeft', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // Shift left by a positive number – should still be zero
        const shifted = ZERO.shiftLeft(10);
        assert.strictEqual(shifted.compareTo(ZERO), 0, 'ZERO.shiftLeft(10) should be zero');
        // Ensure a new instance is returned (not the same object)
        assert.notStrictEqual(shifted, ZERO, 'shiftLeft should return a new BigInteger instance');

        // Shift left by zero – also should be zero
        const shiftedZero = ZERO.shiftLeft(0);
        assert.strictEqual(shiftedZero.compareTo(ZERO), 0, 'ZERO.shiftLeft(0) should be zero');

        done();
    });
});