// test_505.js
const assert = require('assert');
const forge = require('node-forge');

describe('node_forge bit operations', function () {
  it('should set bit 0 (value becomes 1)', function () {
    // start with zero
    const ZERO = new forge.jsbn.BigInteger('0');
    // set the 0‑th bit
    const setBit0 = ZERO.setB