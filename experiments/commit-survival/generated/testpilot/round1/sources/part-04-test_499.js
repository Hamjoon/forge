let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.toString', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;

        // Default radix (should be base 10)
        assert.strictEqual(zero.toString(), '0');

        // Various explicit radices
        assert.strictEqual(zero.toString(2),  '0'); // binary
        assert.strictEqual(zero.toString(8),  '0'); // octal
        assert.strictEqual(zero.toString(10), '0'); // decimal
        assert.strictEqual(zero.toString(16), '0'); // hexadecimal
        assert.strictEqual(zero.toString(36), '0'); // max supported radix

        done();
    });
});