let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.multiplyTo', function(done) {
        // Create a non‑zero BigInteger
        const a = new node_forge.jsbn.BigInteger('12345678901234567890');
        // Destination BigInteger (will receive the result)
        const r = new node_forge.jsbn.BigInteger();

        // Perform the multiplication: ZERO * a -> r
        const ret = node_forge.jsbn.BigInteger.ZERO.multiplyTo(a, r);

        // The method should return the same object that was passed in as the result
        assert.strictEqual(ret, r, 'multiplyTo should return the result object');

        // The result must be zero regardless of the input
        assert.strictEqual(r.compareTo(node_forge.jsbn.BigInteger.ZERO), 0,
            'Result should compare equal to ZERO');
        assert.strictEqual(r.toString(), '0',
            'String representation of the result should be "0"');

        done();
    });
});