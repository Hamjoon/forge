let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use the main forge export

describe('test node_forge', function () {
  it('test node-forge.jsbn.BigInteger.ZERO.exp', function (done) {
    // Shortcut references
    const BigInteger = forge.jsbn.BigInteger;
    const Montgomery = forge.jsbn.Montgomery; // note: NOT a constructor

    // 1. Normal exponentiation (e within range) should yield ZERO
    const zero = BigInteger.ZERO;
    const exponent = 5; // any positive integer < 2^32
    const modulus = new BigInteger('13'); // small prime modulus
    const ctx = Montgomery(modulus); // <-- call as a function, not with `new`
    const result = zero.exp(exponent, ctx);
    // result should be zero (mod modulus)
    assert.strictEqual(result.compareTo(zero), 0,
      'ZERO.exp with valid e should return ZERO');

    // 2. Exponent out of allowed range (e < 1) should return ONE
    const resultLow = zero.exp(0, ctx);
    assert.strictEqual(resultLow.compareTo(BigInteger.ONE), 0,
      'ZERO.exp with e=0 should return ONE');

    // 3. Exponent out of allowed range (e > 0xffffffff) should return ONE
    const largeExp = 0x100000000; // 2^32, just above the limit
    const resultHigh = zero.exp(largeExp, ctx);
    assert.strictEqual(resultHigh.compareTo(BigInteger.ONE), 0,
      'ZERO.exp with e > 0xffffffff should return ONE');

    done();
  });
});