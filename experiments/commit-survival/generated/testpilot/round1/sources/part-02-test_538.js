// test_node_forge.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge BigInteger ZERO', function () {
  it('should have all bits cleared (testBit returns false)', function () {
    const zero = forge.jsbn.BigInteger.ZERO;

    // A set of bit positions to check – all should be false for ZERO
    const positions = [
      0, 1, 2, 5, 15, 31, 32, 63,
      64, 127, 128, 255, 256, 1023
    ];

    positions.forEach(function (n) {
      // testBit returns true if the bit at position n is set
      const result = zero.testB