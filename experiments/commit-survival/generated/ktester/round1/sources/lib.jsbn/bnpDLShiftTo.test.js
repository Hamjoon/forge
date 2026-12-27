const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.dlShiftTo', function () {
  // Retrieve the BigInteger constructor once
  const BigInteger = node_forge.jsbn.BigInteger;

  it('should copy the source unchanged when shifting by 0 digits', function () {
    const a = new BigInteger('12345678901234567890', 10);
    const r = new BigInteger(null);

    a.dlShiftTo(0, r);

    // t (used digit count) and s (sign) must be identical
    assert.strictEqual(r.t, a.t, 't (number of used digits) mismatch');
    assert.strictEqual(r.s, a.s, 's (sign) mismatch');

    // The data arrays up to t must be identical
    const actualData = r.data.slice(0, r.t);
    const expectedData = a.data.slice(0, a.t);
    assert.deepStrictEqual(actualData, expectedData, 'data array mismatch for n = 0');
  });

  it('should shift left by the specified number of digits', function () {
    const n = 2; // number of digit positions to shift
    const a = new BigInteger('5', 10); // simple non‑zero value
    const r = new BigInteger(null);

    a.dlShiftTo(n, r);

    // After shifting, t should increase by n and sign should stay the same
    assert.strictEqual(r.t, a.t + n, 't (number of used digits) should be a.t + n');
    assert.strictEqual(r.s, a.s, 's (sign) should be unchanged');

    // The first n digits of r must be zero
    for (let i = 0; i < n; i++) {
      assert.strictEqual(r.data[i], 0, `r.data[${i}] should be 0 after shift`);
    }

    // The remaining digits must match the original data
    for (let i = 0; i < a.t; i++) {
      assert.strictEqual(
        r.data[i + n],
        a.data[i],
        `r.data[${i + n}] should equal a.data[${i}]`
      );
    }
  });

  it('shifting a zero value should still result in zero (or a zero‑filled representation)', function () {
    const n = 3;
    const a = new BigInteger('0', 10);
    const r = new BigInteger(null);

    a.dlShiftTo(n, r);

    // For a zero value, the sign stays zero.
    assert.strictEqual(r.s, 0, 's should be 0 for a zero result');

    // The resulting t should be a.t + n (a.t is 0 for true zero).
    const expectedT = a.t + n;
    assert.strictEqual(r.t, expectedT, `t should be ${expectedT} after shifting zero`);

    // All digits up to t must be zero.
    const expectedData = new Array(expectedT).fill(0);
    assert.deepStrictEqual(r.data.slice(0, r.t), expectedData, 'data should be zero‑filled for shifted zero');
  });
});
