// test_node_forge.js
const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.jsbn.BigInteger.ZERO.clearBit', function () {
    // Grab the constant ZERO BigInteger
    const zero = node_forge.jsbn.BigInteger.ZERO;

    // Clearing any bit on ZERO should still yield ZERO.
    // clearBit expects a bit index; we can use 0 (or any other index).
    const cleared = zero.clearB