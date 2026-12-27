let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.modPow', function(done) {
        // Create exponent e and modulus m (both positive)
        const e = new node_forge.jsbn.BigInteger('12345678901234567890');
        const m = new node_forge.jsbn.BigInteger('9876543210987654321');

        // Compute 0^e mod m
        const result = node_forge.jsbn.BigInteger.ZERO.modPow(e, m);

        // The result should be zero
        assert.strictEqual(result.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);
        // Ensure the result is a BigInteger instance
        assert.ok(result instanceof node_forge.jsbn.BigInteger);

        // Additional sanity check: 0^1 mod m should also be zero
        const result2 = node_forge.jsbn.BigInteger.ZERO.modPow(node_forge.jsbn.BigInteger.ONE, m);
        assert.strictEqual(result2.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);

        done();
    });
});