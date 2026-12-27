let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.clamp', function(done) {
        // Grab the constant ZERO BigInteger
        const zero = node_forge.jsbn.BigInteger.ZERO;

        // Verify it is zero before calling clamp
        assert.strictEqual(zero.toString(), '0');
        // The sign (s) of a zero BigInteger should be 0
        assert.strictEqual(zero.s, 0);

        // Call clamp – this should be a no‑op for ZERO
        zero.clamp();

        // After clamp it must still represent zero
        assert.strictEqual(zero.toString(), '0');
        // Sign should remain zero
        assert.strictEqual(zero.s, 0);

        done();
    });
});