// test_507.js
const assert = require('assert');
const forge = require('node-forge');

describe('node_forge bit‑manipulation helpers', function () {
  /**
   * Helper that toggles a given bit (0‑based) on a number.
   * Returns a new Number instance so we can call .toString(10) on it.
   */
  function toggleBit(num, bit) {
    return num ^ (1 << bit);
  }

  /**
   * Helper that clears a given bit (0‑based) on a number.
   * Returns a new Number instance.
   */
  function clearB