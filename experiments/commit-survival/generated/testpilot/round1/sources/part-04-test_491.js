let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.rShiftTo', function(done) {
        // shift by 0
        const r0 = new node_forge.jsbn.BigInteger();
        node_forge.jsbn.BigInteger.ZERO.rShiftTo(0, r0);
        assert.strictEqual(r0.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'ZERO shifted by 0 should be zero');
        // rShiftTo does not return a value (returns undefined), so we only verify the result object

        // shift by a positive number
        const r1 = new node_forge.jsbn.BigInteger();
        node_forge.jsbn.BigInteger.ZERO.rShiftTo(10, r1);
        assert.strictEqual(r1.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'ZERO shifted by 10 should be zero');

        // shift by a large number
        const r2 = new node_forge.jsbn.BigInteger();
        node_forge.jsbn.BigInteger.ZERO.rShiftTo(12345, r2);
        assert.strictEqual(r2.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'ZERO shifted by a large n should be zero');

        // ensure the constant ZERO itself is unchanged
        assert.strictEqual(node_forge.jsbn.BigInteger.ZERO.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'ZERO constant should remain zero');

        done();
    });
});