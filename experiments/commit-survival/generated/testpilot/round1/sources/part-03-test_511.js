// test_502.js
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('should create big integers and set bits correctly', function () {
    // Create big integers
    const one = new forge.jsbn.BigInteger('1');
    const zero = new forge.jsbn.BigInteger('0');

    // Verify the value of 1
    assert.strictEqual(one.toString(), '1');

    // Set the 5th bit (2^5 = 32)
    const thirtyTwo = zero.setB