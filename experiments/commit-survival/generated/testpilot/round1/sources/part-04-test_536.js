// test_506.js
const assert = require('assert');
const forge = require('node-forge');

// node-forge exposes the jsbn implementation as `forge.jsbn`
const { BigInteger } = forge.jsbn;

describe('node-forge bit‑operations', function () {
  /**
   * 1. Set bit 5 on a zero value.
   *    2⁵ = 32, so the resulting integer should be "32".
   */
  it('toggles bit 5 on ZERO → 32', function () {
    const ZERO = new BigInteger('0');
    const toggleBit5 = ZERO.flipB