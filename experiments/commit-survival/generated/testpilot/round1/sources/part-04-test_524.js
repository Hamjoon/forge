/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge BigInteger.changeBit', function () {
  // Shortcut to the BigInteger class
  const BigInteger = forge.jsbn.BigInteger;

  // Helper to compare two BigIntegers for equality
  function assertBigIntEqual(actual, expected, msg) {
    assert.strictEqual(
      actual.compareTo(expected),
      0,
      msg || `expected ${expected.toString(16)} but got ${actual.toString(16)}`
    );
  }

  // Bitwise operation helpers used by changeBit
  const opSet   = (x, y) => x | y;   // set bit
  const opClear = (x, y) => x & ~y;  // clear bit
  const opFlip  = (x, y) => x ^ y;   // flip bit

  it(n, opFlip);
      const expectedSet = BigInteger.ONE.shiftLeft(n);
      assertBigIntEqual(flippedFromZero, expectedSet, `flip zero bit ${n}`);

      // Flip the same bit again -> back to zero
      const flippedBack = flippedFromZero.changeB