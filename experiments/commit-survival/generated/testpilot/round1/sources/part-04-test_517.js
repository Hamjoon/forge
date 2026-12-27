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

  it('should correctly set bits using changeBit', function () {
    const positions = [0, 1, 5, 10, 31, 63];
    positions.forEach(n => {
      const expected = BigInteger.ONE.shiftLeft(n);          // 1 << n
      const result   = BigInteger.ZERO.changeB