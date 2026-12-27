/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

// Exported constructor
const BigInteger = node_forge.jsbn.BigInteger;

// -----------------------------------------------------------------------------
// Helper constants & functions (mirroring jsbn internals)
// NOTE: node‑forge's jsbn uses DB = 26 (not 28) and DM = 2^26‑1.
const DB = 26;                     // digit size in bits (as used by jsbn)
const DM = (1 << DB) - 1;          // digit mask  (2^DB - 1)

/**
 * Create a BigInteger from a JavaScript number.
 * The jsbn constructor can be invoked with a decimal string (or hexadecimal
 * string with a radix). Using a string avoids the need for the dummy RNG that
 * the numeric constructor expects.
 *
 * @param {number} n
 * @returns {BigInteger}
 */
function bigIntFromNumber(n) {
  // `BigInteger` parses a signed decimal string correctly.
  return new BigInteger(n.toString());
}

/**
 * Return a plain object representing the internal state of a BigInteger.
 * This is used for deep‑strict equality checks in the tests.
 *
 * @param {BigInteger} bi
 * @returns {{t:number,s:number,data:number[]}}
 */
function repr(bi) {
  // `t` is the number of used digits; slice the data array accordingly.
  return {
    t: bi.t,
    s: bi.s,
    data: bi.data.slice(0, bi.t)
  };
}

// -----------------------------------------------------------------------------
// Test suite for `jsbn.BigInteger.prototype.not`
describe('jsbn.BigInteger.prototype.not', function () {
  // -------------------------------------------------------------------------
  it('should return the bitwise NOT of zero as -1', function () {
    const zero = bigIntFromNumber(0);
    const notZero = zero.not();

    // Expected result is -1 – build the expectation using the helper.
    const expected = repr(bigIntFromNumber(-1));
    assert.deepStrictEqual(repr(notZero), expected);
    // Ensure original value is untouched
    assert.deepStrictEqual(repr(zero), { t: 0, s: 0, data: [] });
  });

  // -------------------------------------------------------------------------
  it('should return -(x+1) for a positive integer x', function () {
    const values = [1, 5, 123, 0x7fffffff]; // a few representative numbers
    values.forEach((num) => {
      const bi = bigIntFromNumber(num);
      const notBi = bi.not();

      const expected = bigIntFromNumber(-(num + 1));
      assert.strictEqual(notBi.equals(expected), true);
      // original must stay unchanged
      assert.strictEqual(bi.equals(bigIntFromNumber(num)), true);
    });
  });

  // -------------------------------------------------------------------------
  it('should correctly invert a negative integer', function () {
    const values = [-1, -2, -10, -0x80000000];
    values.forEach((num) => {
      const bi = bigIntFromNumber(num);
      const notBi = bi.not();

      // Bitwise NOT of a negative number is -(x+1) as well
      const expected = bigIntFromNumber(-(num + 1));
      assert.strictEqual(notBi.equals(expected), true);
      // original must stay unchanged
      assert.strictEqual(bi.equals(bigIntFromNumber(num)), true);
    });
  });

  // -------------------------------------------------------------------------
  it('bnNot – zero operand (t = 0)', function () {
    const zero = bigIntFromNumber(0); // ZERO has t = 0, s = 0
    const notZero = zero.not();

    const expected = repr(bigIntFromNumber(-1));
    assert.deepStrictEqual(repr(notZero), expected,
      'NOT of zero should have the representation of -1');

    // Ensure the original instance is unchanged.
    assert.deepStrictEqual(repr(zero), { t: 0, s: 0, data: [] });
  });

  // -------------------------------------------------------------------------
  it('bnNot – positive single‑digit integer', function () {
    const values = [5]; // representative positive single‑digit numbers
    values.forEach(num => {
      const bi = bigIntFromNumber(num);
      const notBi = bi.not();

      const expected = {
        t: 1,
        s: -1,
        data: [DM ^ num] // digitwise inversion, sign flips
      };
      assert.deepStrictEqual(repr(notBi), expected,
        `NOT of ${num} should invert the digit and sign`);

      // Original must stay untouched.
      assert.deepStrictEqual(repr(bi), { t: 1, s: 0, data: [num] });
    });
  });

  // -------------------------------------------------------------------------
  it('bnNot – negative single‑digit integer', function () {
    const values = [-5];
    values.forEach(num => {
      const bi = bigIntFromNumber(num); // negative representation
      const notBi = bi.not();

      // For negative numbers the result is -(x+1)
      const expected = repr(bigIntFromNumber(-(num + 1)));
      assert.deepStrictEqual(repr(notBi), expected,
        `NOT of ${num} should produce the value -(x+1)`);

      // Original unchanged.
      assert.deepStrictEqual(repr(bi), { t: 1, s: -1, data: [Math.abs(num)] });
    });
  });

  // -------------------------------------------------------------------------
  it('bnNot – multi‑digit integer (involution test)', function () {
    // 64‑bit hex value occupies three internal digits (DB = 26).
    const original = new BigInteger('123456789ABCDEF0', 16);
    const notOnce = original.not();

    // After one NOT: each digit is DM ^ originalDigit, sign flips.
    const expectedDigits = original.data.slice(0, original.t).map(d => DM ^ d);
    const expectedFirst = {
      t: original.t,
      s: -1,
      data: expectedDigits
    };
    assert.deepStrictEqual(repr(notOnce), expectedFirst,
      'First NOT should invert each digit and flip sign');

    // Second NOT must restore the original value and sign.
    const notTwice = notOnce.not();
    assert.deepStrictEqual(repr(notTwice), repr(original),
      'Second NOT should return the original BigInteger');
  });

  // -------------------------------------------------------------------------
  it('bnNot – multi‑digit where highest digit becomes zero (t unchanged)', function () {
    // Construct (DM << DB) + 1  => decimal "72057593769492481"
    const high = bigIntFromNumber(DM);
    const value = high.shiftLeft(DB).add(BigInteger.ONE); // DM*2^DB + 1
    const notValue = value.not();

    // Expected: low digit = DM ^ 1, high digit = DM ^ DM = 0, sign = -1
    const expected = {
      t: 2,
      s: -1,
      data: [DM ^ 1, 0]
    };
    assert.deepStrictEqual(repr(notValue), expected,
      'NOT should keep t = 2 even though the most‑significant digit becomes zero');
  });

  // -------------------------------------------------------------------------
  it('bnNot – immutability (original object unchanged)', function () {
    const bi = bigIntFromNumber(5);
    const notBi = bi.not();

    // Verify returned object.
    const expected = {
      t: 1,
      s: -1,
      data: [DM ^ 5]
    };
    assert.deepStrictEqual(repr(notBi), expected);

    // Original must be exactly as before.
    const originalExpected = { t: 1, s: 0, data: [5] };
    assert.deepStrictEqual(repr(bi), originalExpected);
  });

  // -------------------------------------------------------------------------
  it('bnNot – positive multi‑digit with mixed zero and non‑zero digits', function () {
    // Hex string produces three digits: [0x0FFFFFFF, 0x0, 0x00BC614E]
    const original = new BigInteger('12345678FFFFFFFF', 16);
    const notBi = original.not();

    // Compute expected digits manually.
    const expectedDigits = original.data.slice(0, original.t).map(d => DM ^ d);
    const expected = {
      t: original.t,
      s: -1,
      data: expectedDigits
    };
    assert.deepStrictEqual(repr(notBi), expected,
      'NOT should correctly handle zero digits and keep the original digit count');
  });

  // -------------------------------------------------------------------------
  it('bnNot – called with `this` equal to null should not throw', function () {
    assert.doesNotThrow(() => {
      // Directly invoke the method with an explicit `this`.
      // The method will treat `null` as an object and return a new BigInteger.
      // We only need to ensure no exception is raised.
      BigInteger.prototype.not.call(null);
    });
  });

  // -------------------------------------------------------------------------
  it('bnNot – called with `this` equal to undefined should not throw', function () {
    assert.doesNotThrow(() => {
      BigInteger.prototype.not.call(undefined);
    });
  });
});
