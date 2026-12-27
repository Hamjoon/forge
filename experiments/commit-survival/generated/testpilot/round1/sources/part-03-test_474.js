const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('BigInteger.ZERO.modPow works as expected', function () {
    const BigInteger = forge.jsbn.BigInteger;
    const zero = BigInteger.ZERO;

    // Zero raised to a positive exponent should be zero (mod any modulus)
    const expPositive = new BigInteger('5');
    const modulus = new BigInteger('13');
    const resultPositive = zero.modPow(expPositive, modulus);
    assert.strictEqual(resultPositive.toString(), '0');

    // Zero raised to the zero exponent should be 1 (mod any modulus)
    const expZero = new BigInteger('0');
    const resultZero = zero.modPow(expZero, modulus);
    assert.strictEqual(resultZero.toString(), '1');
  });
});