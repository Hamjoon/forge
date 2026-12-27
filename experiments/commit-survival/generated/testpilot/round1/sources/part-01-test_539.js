// test_523.js
const { describe, it } = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('node_forge BigInteger bit‑flipping', function () {
  it('should return to zero after flipping the same bit twice', function () {
    // start with zero
    const bi = forge.jsbn.BigInteger.ZERO.clone();

    // flip bit 0 twice
    bi.flipB