let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.jsbn.BigInteger.ZERO.modInverse', function () {
    const BigInteger = node_forge.jsbn.BigInteger;

    // Helper to create a BigInteger from a decimal string
    const make = (s) => new BigInteger(s);

    // Test with an odd modulus – the inverse of 0 is defined as 0
    const oddMod = make('7');
    const invOdd = BigInteger.ZERO.modInverse(oddMod);
    assert(invOdd.equals(BigInteger.ZERO), 'ZERO.modInverse(odd) should be ZERO');

    // Test with an even modulus – should throw because 0 has no inverse
    const evenMod = make('8');
    assert.throws(
      () => BigInteger.ZERO.modInverse(evenMod),
      /inverse/,
      'ZERO.modInverse(even) should throw'
    );

    // Test with modulus zero – should also throw (invalid modulus)
    const zeroMod = make('0');
    assert.throws(
      () => BigInteger.ZERO.modInverse(zeroMod),
      /inverse/,
      'ZERO.modInverse(0) should throw'
    );
  });
});