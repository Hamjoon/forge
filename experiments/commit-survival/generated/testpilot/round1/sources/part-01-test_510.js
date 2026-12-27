let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.multiplyUpperTo', function(done) {
        // Prepare operands
        const a = new node_forge.jsbn.BigInteger('123456789'); // any non‑zero integer
        const r = new node_forge.jsbn.BigInteger('987654321'); // destination buffer

        // Call multiplyUpperTo with n = 2 (greater than the length of ZERO)
        // NOTE: multiplyUpperTo does not return a value (it mutates `r` in‑place),
        // so we only need to verify that `r` has been set to ZERO.
        node_forge.jsbn.BigInteger.ZERO.multiplyUpperTo(a, 2, r);

        // The result must be exactly ZERO, regardless of the inputs
        assert.strictEqual(r.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'Result of ZERO.multiplyUpperTo should be ZERO');

        // Additional edge case: n = 0 should also leave r as ZERO
        const r2 = new node_forge.jsbn.BigInteger('111111111');
        node_forge.jsbn.BigInteger.ZERO.multiplyUpperTo(a, 0, r2);
        assert.strictEqual(r2.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'Result of ZERO.multiplyUpperTo with n=0 should be ZERO');

        done();
    });
});