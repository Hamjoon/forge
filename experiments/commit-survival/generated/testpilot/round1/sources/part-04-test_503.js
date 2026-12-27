let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.toRadix', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // Default radix (null/undefined) should be base 10 and return "0"
        assert.strictEqual(ZERO.toRadix(), "0");
        assert.strictEqual(ZERO.toRadix(undefined), "0");
        assert.strictEqual(ZERO.toRadix(null), "0");

        // Valid radices within 2..36 should also return "0"
        assert.strictEqual(ZERO.toRadix(2), "0");
        assert.strictEqual(ZERO.toRadix(10), "0");
        assert.strictEqual(ZERO.toRadix(16), "0");
        assert.strictEqual(ZERO.toRadix(36), "0");

        // Invalid radices (<2 or >36) should fall back to "0"
        assert.strictEqual(ZERO.toRadix(1), "0");
        assert.strictEqual(ZERO.toRadix(0), "0");
        assert.strictEqual(ZERO.toRadix(-5), "0");
        assert.strictEqual(ZERO.toRadix(37), "0");
        assert.strictEqual(ZERO.toRadix(100), "0");

        done();
    });
});