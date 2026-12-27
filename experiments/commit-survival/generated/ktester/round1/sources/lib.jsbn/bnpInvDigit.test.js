const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.invDigit', function () {
  // Shared references to the constructor and some internal constants
  let BigInteger;
  let DB;
  let DV;

  // Helper to create a BigInteger from a native number without triggering the
  // rng‑dependent `fromNumber` path (which requires a random generator).  By
  // passing a decimal string the constructor uses `fromString` instead.
  function bigIntFromNumber(num) {
    return new BigInteger(num.toString(10));
  }

  before(function () {
    // Grab the constructor from the exported namespace
    BigInteger = node_forge.jsbn.BigInteger;
    // DB = bits per digit, DV = 2^DB (the modulus used by invDigit)
    DB = BigInteger.prototype.DB;
    DV = BigInteger.prototype.DV;
  });

  it('should return 0 for a zero value (t < 1)', function () {
    const bi = bigIntFromNumber(0);
    const result = bi.invDigit();
    assert.strictEqual(result, 0, 'invDigit(0) should be 0');
  });

  it('should return 0 for an even value', function () {
    const bi = bigIntFromNumber(2); // even number
    const result = bi.invDigit();
    assert.strictEqual(result, 0, 'invDigit(even) should be 0');
  });

  it('should return the correct negative inverse for odd value 1', function () {
    const bi = bigIntFromNumber(1);
    const inv = bi.invDigit(); // this is the negative inverse
    // For x = 1, the modular inverse y = 1, so the method returns DV - 1
    const expected = DV - 1;
    assert.strictEqual(inv, expected, 'invDigit(1) should be DV-1');
    // Verify the definition: (x * (DV - inv)) % DV === 1
    const check = (1 * (DV - inv)) % DV;
    assert.strictEqual(check, 1);
  });

  // Helper to test arbitrary odd numbers
  function testOddValue(val) {
    const bi = bigIntFromNumber(val);
    const inv = bi.invDigit();

    // inv should be a non‑negative integer less than DV
    assert.ok(Number.isInteger(inv), 'invDigit should return an integer');
    assert.ok(inv >= 0 && inv < DV, 'invDigit result out of range');

    // invDigit works on the *least‑significant digit* of the number,
    // i.e. on val modulo DV.
    const lowDigit = val % DV; // same as the digit that invDigit used
    // Compute the positive inverse y = (DV - inv) mod DV
    const y = (DV - inv) % DV;
    // Verify that y is indeed the modular inverse of the low digit modulo DV
    const prod = (lowDigit * y) % DV;
    assert.strictEqual(prod, 1, `modular inverse check failed for ${val}`);
  }

  it('should compute correct negative inverse for a set of odd numbers', function () {
    const oddSamples = [
      3, 5, 7, 9, 11, 13, 15, 17,
      31, 12345, 0x7fffffff // 2147483647 in decimal
    ];
    oddSamples.forEach(testOddValue);
  });

  it('should return 0 when the number has no digits (t < 1)', function () {
    // new BigInteger('0') results in t === 0, which triggers the early‑return.
    const bi = bigIntFromNumber(0);
    const result = bi.invDigit();
    assert.strictEqual(result, 0, 'invDigit should return 0 for t < 1');
  });

  it('should return 0 for an even value (including 0)', function () {
    // Even numbers have the least‑significant bit cleared, so invDigit must be 0.
    const evenValues = [0, 2, 4, 10, 123456];
    evenValues.forEach(val => {
      const bi = bigIntFromNumber(val);
      const result = bi.invDigit();
      assert.strictEqual(result, 0, `invDigit(${val}) should be 0`);
    });
  });
});
