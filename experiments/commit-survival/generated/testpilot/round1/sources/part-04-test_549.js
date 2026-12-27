let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.clone', function(done) {
        // Get the ZERO constant and clone it
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const clone = zero.clone();

        // The clone should be a different object
        assert.notStrictEqual(clone, zero, 'clone should not be the same reference as the original');

        // The clone should have the same numeric value as ZERO
        // compareTo returns 0 when values are equal
        assert.strictEqual(clone.compareTo(zero), 0, 'clone should be numerically equal to ZERO');

        // Changing the clone should not affect the original ZERO
        const one = node_forge.jsbn.BigInteger.ONE;
        const modifiedClone = clone.add(one); // clone + 1

        // The original ZERO must still be zero
        assert.strictEqual(zero.compareTo(node_forge.jsbn.BigInteger.ZERO), 0, 'original ZERO should remain unchanged');

        // The modified clone should now be ONE
        assert.strictEqual(modifiedClone.compareTo(one), 0, 'modified clone should equal ONE');

        done();
    });
});