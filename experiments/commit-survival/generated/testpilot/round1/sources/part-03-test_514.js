const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.jsbn.BigInteger.ZERO.setBit', function () {
    // Grab the constant ZERO from node‑forge's BigInteger implementation
    const ZERO = forge.jsbn.BigInteger.ZERO;

    // Verify that ZERO really represents 0
    assert.strictEqual(ZERO.toString(), '0');

    // Test a few bit positions – setting a bit on zero should give 2^n
    const cases = [
      { n: 0, expected: '1' },      // 2^0
      { n: 1, expected: '2' },      // 2^1
      { n: 5, expected: '32' },     // 2^5
      { n: 10, expected: '1024' }   // 2^10
    ];

    cases.forEach(({ n, expected }) => {
      const result = ZERO.setB})    })
})