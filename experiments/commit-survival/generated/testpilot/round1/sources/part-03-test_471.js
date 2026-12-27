let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.exp', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Zero raised to a positive exponent should be zero (mod any modulus)
        const expPositive = new BigInteger('5');
        const modulus = new BigInteger('13');
        const resultPositive = zero.exp(expPositive, modulus);
        assert.strictEqual(resultPositive.toString(), '0');

        // Zero raised to the zero exponent should be 1 (mod any modulus)
        const expZero = new BigInteger('0');
        const resultZero = zero.exp(expZero, modulus);
        assert.strictEqual(resultZero.toString(), '1');

        done();
    });
});