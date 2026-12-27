let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.negate', function(done) {
        // Obtain the constant ZERO from the jsbn library
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // Negate ZERO
        const negated = zero.negate();

        // The result should still be zero
        assert(negated.equals(zero), 'Negating ZERO should produce ZERO');

        // Additionally, ensure the sign is non‑negative (zero is not negative)
        // jsbn represents zero with a sign of 0, so we can check the internal sign field
        // (this is safe because we are not relying on any external resources)
        assert.strictEqual(negated.signum(), 0, 'Sign of negated ZERO should be 0');

        done();
    });
});