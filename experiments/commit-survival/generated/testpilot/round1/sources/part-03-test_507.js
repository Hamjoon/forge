// test_503.js
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // -----------------------------------------------------------------
  // Test that a BigInteger representing 32 converts to the string "32"
  // -----------------------------------------------------------------
  it('should set a higher bit without altering lower bits', function () {
    const ZERO = new forge.jsbn.BigInteger('0');

    // set the 10th bit (zero‑based) – this creates 2^10
    const twoPow10 = ZERO.setB