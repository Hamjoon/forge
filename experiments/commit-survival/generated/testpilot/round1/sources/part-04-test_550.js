let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.clone', function(done) {
        // Obtain the ZERO constant and clone it
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // clone must be mutable, so use let
        let clone = zero.clone();

        // The clone should be a different object
        assert.notStrictEqual(clone, zero, 'clone should not be the same reference as ZERO');

        // The clone should represent the same numeric value (0)
        assert.strictEqual(clone.compareTo(zero), 0, 'clone should be equal to ZERO');

        // Mutate the clone and verify that ZERO remains unchanged
        // In node-forge, add returns a new BigInteger rather than mutating the original,
        // so we need to reassign the result.
        clone = clone.add(node_forge.jsbn.BigInteger.ONE); // now clone should be 1

        // Clone should now equal ONE
        assert.strictEqual(clone.compareTo(node_forge.jsbn.BigInteger.ONE), 0,
            'clone should now be ONE after addition');

        // Original ZERO should still be ZERO
        assert.strictEqual(zero.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'ZERO should remain unchanged after cloning and mutating the clone');

        done();
    });
});