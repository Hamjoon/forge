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
  it(5);        // flip the 5th bit
    assert.strictEqual(toggleBit5.toString(10), '32');
  });
});