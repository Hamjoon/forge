let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.abs', function(done) {
        // Obtain the ZERO constant from the jsbn implementation
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // Call abs() on ZERO
        const absZero = zero.abs();

        // The result should be a BigInteger instance
        assert.ok(absZero instanceof node_forge.jsbn.BigInteger, 'Result should be a BigInteger');

        // The absolute value of zero should still be zero
        // compareTo returns 0 when the numbers are equal
        assert.strictEqual(absZero.compareTo(zero), 0, 'abs() of ZERO should equal ZERO');

        // Additionally, ensure the sign is non‑negative (zero is non‑negative)
        // In jsbn, a negative number has a sign of -1, zero has sign 0
        // The sign property is internal; we can infer non‑negativity via compareTo
        assert.ok(absZero.compareTo(zero) >= 0, 'abs() of ZERO should be non‑negative');

        done();
    });
});