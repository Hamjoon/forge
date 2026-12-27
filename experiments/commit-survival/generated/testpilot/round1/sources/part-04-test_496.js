let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.toString', function(done) {
        // ZERO should always stringify to "0" regardless of the radix (base)
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // Test common radices
        assert.strictEqual(zero.toString(10), "0", "Base 10 representation should be '0'");
        assert.strictEqual(zero.toString(2), "0", "Base 2 representation should be '0'");
        assert.strictEqual(zero.toString(16), "0", "Base 16 representation should be '0'");
        // Test edge cases: the smallest allowed radix (2) and the largest (36)
        assert.strictEqual(zero.toString(2), "0", "Base 2 (minimum) representation should be '0'");
        assert.strictEqual(zero.toString(36), "0", "Base 36 (maximum) representation should be '0'");
        done();
    });
});