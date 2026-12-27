const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.clamp', function () {
  // The BigInteger constructor and its prototype are exposed via node_forge.jsbn
  const BigInteger = node_forge.jsbn.BigInteger;

  // Helper to hold the instance for each test
  let bi;

  beforeEach(function () {
    bi = null;
  });

  afterEach(function () {
    bi = null;
  });

  it('should remove trailing zero words for a positive number', function () {
    // Create a positive BigInteger (value = 12345)
    bi = new BigInteger('12345', 10);
    // Manually add an extra high word that equals the sign mask (0 for positive)
    bi.t = bi.t + 1;               // increase length
    bi.data[bi.t - 1] = 0;         // extra word is zero (same as sign bits)

    // Ensure the extra word is present before clamping
    assert.strictEqual(bi.t, 2);

    // Invoke the clamp method
    bi.clamp();

    // After clamping, the extra word should be removed
    assert.strictEqual(bi.t, 1);
    // The value should still represent the original number
    assert.strictEqual(bi.toString(10), '12345');
  });

  it('should remove trailing sign‑mask words for a negative number', function () {
    // Create a negative BigInteger (value = -5)
    bi = new BigInteger('-5', 10);
    // The internal sign mask is DM (all bits set)
    const signMask = bi.DM;

    // Manually add an extra high word equal to the sign mask
    bi.t = bi.t + 1;
    bi.data[bi.t - 1] = signMask;

    // Verify the extra word exists
    assert.strictEqual(bi.t, 2);

    // Clamp should drop the extra sign‑mask word
    bi.clamp();

    assert.strictEqual(bi.t, 1);
    // The numeric value should remain unchanged
    assert.strictEqual(bi.toString(10), '-5');
  });

  it('should leave t unchanged when no excess words are present', function () {
    bi = new BigInteger('0', 10); // zero
    const originalT = bi.t;
    bi.clamp();
    assert.strictEqual(bi.t, originalT);
  });
});
