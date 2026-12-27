let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.and', function(done) {
        // Create a non‑zero BigInteger from a hex string
        const hex = "123456789abcdef";
        const a = new node_forge.jsbn.BigInteger(hex, 16);

        // Perform the AND operation with ZERO
        const result = node_forge.jsbn.BigInteger.ZERO.and(a);

        // The result should be ZERO regardless of the operand
        assert.strictEqual(result.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            "ZERO.and(a) should produce ZERO");

        // Ensure the original operand was not mutated
        const aCopy = new node_forge.jsbn.BigInteger(hex, 16);
        assert.strictEqual(a.compareTo(aCopy), 0,
            "Original operand should remain unchanged");

        done();
    });
});