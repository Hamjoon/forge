let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.addTo', function(done) {
        // Create a non‑zero BigInteger
        const a = new node_forge.jsbn.BigInteger('12345678901234567890');
        // Prepare a destination BigInteger
        const r = new node_forge.jsbn.BigInteger();

        // Perform the addition: ZERO + a -> r
        const ret = node_forge.jsbn.BigInteger.ZERO.addTo(a, r);

        // The returned object should be the same as the destination
        assert.strictEqual(ret, r, 'addTo should return the destination object');

        // The result should equal the original operand a
        assert(r.equals(a), 'ZERO.addTo should produce a result equal to the operand');

        // Ensure that the original operand a was not modified
        assert(a.equals(new node_forge.jsbn.BigInteger('12345678901234567890')),
               'Original operand should remain unchanged');

        // Additional sanity check: adding ZERO to ZERO yields ZERO
        const zeroResult = new node_forge.jsbn.BigInteger();
        node_forge.jsbn.BigInteger.ZERO.addTo(node_forge.jsbn.BigInteger.ZERO, zeroResult);
        assert(zeroResult.equals(node_forge.jsbn.BigInteger.ZERO),
               'ZERO + ZERO should equal ZERO');

        done();
    });
});