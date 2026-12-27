const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.byteValue', function () {
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Grab the constructor exported by node‑forge
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Helper to create a BigInteger from a signed 32‑bit integer.
  // The jsbn constructor does **not** accept a raw number; we pass the
  // decimal string representation instead (which works for both positive
  // and negative values).
  function makeBigInt(val) {
    return new BigInteger(val.toString());
  }

  it('should return 0 for the integer zero', function () {
    const bi = makeBigInt(0);
    assert.strictEqual(bi.byteValue(), 0);
  });

  it('should return the correct signed byte for positive values within one byte', function () {
    const bi = makeBigInt(127); // 0x7F
    assert.strictEqual(bi.byteValue(), 127);
  });

  it('should wrap to a negative signed byte when the low byte is >= 0x80', function () {
    const bi = makeBigInt(128); // 0x80 -> -128 as signed byte
    assert.strictEqual(bi.byteValue(), -128);
  });

  it('should correctly handle negative numbers', function () {
    const bi = makeBigInt(-1);
    // -1 is represented with all bits set; low byte is 0xFF -> -1 as signed byte
    assert.strictEqual(bi.byteValue(), -1);
  });

  it('should return the low‑order byte of a multi‑byte integer (positive)', function () {
    const bi = makeBigInt(0x123456); // low byte = 0x56 = 86
    assert.strictEqual(bi.byteValue(), 0x56);
  });

  it('should return the low‑order signed byte of a multi‑byte integer (negative)', function () {
    // Create a negative number whose low byte is 0xAA (170) → signed -86
    const bi = makeBigInt(-0x123456);
    const expected = ((bi.data[0] << 24) >> 24); // same logic as bnByteValue
    assert.strictEqual(bi.byteValue(), expected);
  });

  // Comprehensive table of cases used by the final test.
  const cases = [
    {value: 0, expected: 0, description: 'zero'},
    {value: 127, expected: 127, description: 'positive within one byte'},
    {value: 128, expected: -128, description: 'wrap to negative when low byte >= 0x80'},
    {value: -1, expected: -1, description: 'negative -1'},
    {value: 0x123456, expected: 0x56, description: 'positive multi‑byte low byte'},
    {value: -0x123456, expected: -86, description: 'negative multi‑byte low byte'}
  ];

  it('should return the correct signed byte for all defined cases', function () {
    cases.forEach(function (tc) {
      const bi = makeBigInt(tc.value);
      const actual = bi.byteValue();
      assert.strictEqual(
        actual,
        tc.expected,
        `Failed case: ${tc.description} (value: ${tc.value}) – expected ${tc.expected}, got ${actual}`
      );
    });
  });
});
