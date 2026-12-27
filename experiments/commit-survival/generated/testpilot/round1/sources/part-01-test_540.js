const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('should flip bit 5 to get 32 and then back to zero', function () {
    // Use Forge's BigInteger implementation
    const BigInteger = forge.jsbn.BigInteger;

    // Start with zero
    let num = new BigInteger('0');

    // Flip (set) bit 5
    num = num.setB    })
})