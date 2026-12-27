// test_487.js
const assert = require('assert');
const forge = require('node-forge');
const BigInteger = forge.jsbn.BigInteger;

describe('test node_forge', function () {
  // No need for the `done` callback because this test is synchronous.
  it('test node_forge.jsbn.BigInteger.ZERO.invDigit', function () {
    // Call the method we want to test.
    const result = BigInteger.ZERO.invDig