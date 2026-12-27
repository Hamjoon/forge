let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.jsbn.BigInteger.ZERO.testBit', function () {
    const BigInteger = node_forge.jsbn.BigInteger;

    // ZERO should have no bits set – test a couple of positions
    assert.strictEqual(BigInteger.ZERO.testB)    })
})