let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.multiplyLowerTo', function(done) {
        // Create a non‑zero BigInteger
        const a = new node_forge.jsbn.BigInteger('12345678901234567890');
        // Destination BigInteger (initially non‑zero to ensure it gets overwritten)
        const r = new node_forge.jsbn.BigInteger('1');
        // Number of lower words to multiply (any positive integer)
        const n = 3;

        // Perform the operation
        const ret = node_forge.jsbn.BigInteger.ZERO.multiplyLowerTo(a, n, r);

        // The method should return the destination object
        assert.strictEqual(ret, r, 'multiplyLowerTo should return the result object');

        // The result must be zero regardless of the inputs
        assert.ok(r.equals(node_forge.jsbn.BigInteger.ZERO), 'Result should be zero');

        // Ensure the source operand was not modified
        assert.ok(a.equals(new node_forge.jsbn.BigInteger('12345678901234567890')),
                  'Source operand should remain unchanged');

        done();
    });
});