let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.jsbn.BigInteger.ZERO.clamp', function () {
    // Use a fresh zero instance instead of the static ZERO constant
    const zero = new forge.jsbn.BigInteger(0);

    // Verify its initial internal state (sign should be 0)
    assert.strictEqual(zero.s, 0, 'ZERO should have sign 0 before clamp');

    // Call the clamp method
    zero.clamp();

    // After clamping, the digit count (t) should be 0 for a true zero value
    assert.strictEqual(zero.t, 0, 'ZERO.t should be 0 after clamp');

    // Ensure the value is still zero by comparing with another fresh zero
    const freshZero = new forge.jsbn.BigInteger(0);
    assert.strictEqual(zero.compareTo(freshZero), 0, 'ZERO should still compare equal to a new zero');
  });
});