// test_507.js
const assert = require('assert');
const forge = require('node-forge');

describe('node_forge bit‑manipulation helpers', function () {
  /**
   * Helper that toggles a given bit (0‑based) on a number.
   * Returns a new Number instance so we can call .toString(10) on it.
   */
  function toggleBit('should toggle bit 5 on the value 32 and get back 0', function () {
    const THIRTY_TWO = 32;
    const toggleBit5 = toggleB