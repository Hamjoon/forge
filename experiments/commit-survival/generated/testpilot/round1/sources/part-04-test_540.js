// test_505.js
const assert = require('assert');
const forge = require('node-forge');

describe('node_forge bit operations', function () {
  it('should set bit 5 (value becomes 32)', function () {
    // start with zero
    const ZERO = new forge.jsbn.BigInteger('0');
    // set the 5‑th bit
    const setBit5 = ZERO.setB