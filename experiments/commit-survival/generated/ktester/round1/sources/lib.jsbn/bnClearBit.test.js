const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a BigInteger from a JavaScript number or string.
 * The `node-forge` BigInteger constructor expects a string representation
 * for numeric values; passing a raw Number can trigger the `fromNumber`
 * path which requires a random number generator and throws.
 *
 * @param {number|string} value - The numeric value to wrap.
 * @returns {object} A `node_forge.jsbn.BigInteger` instance.
 */
function bigInt(value) {
  // Ensure we always pass a string (or keep a string as‑is)
  return new node_forge.jsbn.BigInteger(value.toString());
}

/**
 * The `clearBit` method of `jsbn.BigInteger` mutates the instance and
 * returns the same object. To keep the original value unchanged in our
 * tests we clone the instance before invoking `clearBit`.
 *
 * @param {object} bi - The original BigInteger.
 * @param {number} n  - Bit index to clear.
 * @returns {object}   - A new BigInteger with the requested bit cleared.
 */
function clearBitImmutable(bi, n) {
  // `clone` is provided by jsbn; if for any reason it is missing we fall back
  // to constructing a new instance from the decimal string representation.
  const copy = typeof bi.clone === 'function' ? bi.clone() : bigInt(bi.toString());
  return copy.clearBit(n);
}

describe('jsbn.BigInteger.prototype.clearBit', function () {
  let base;

  // Runs once before all tests
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create a fresh BigInteger instance
  beforeEach(function () {
    // 15 (binary 1111) gives us several bits to manipulate
    base = bigInt(15);
  });

  // Runs after each test – clean up references
  afterEach(function () {
    base = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should clear the least‑significant bit', function () {
    const cleared = clearBitImmutable(base, 0); // clear bit 0 -> 1110 (14)
    assert.strictEqual(cleared.intValue(), 14, 'LSB should be cleared to 14');
    // original object must stay unchanged
    assert.strictEqual(base.intValue(), 15, 'Original value must remain 15');
  });

  it('should clear a middle bit without affecting other bits', function () {
    // 15 = 1111, clearing bit 2 (zero‑based) -> 1011 (11)
    const cleared = clearBitImmutable(base, 2);
    assert.strictEqual(cleared.intValue(), 11, 'Bit 2 should be cleared to 11');
    assert.strictEqual(base.intValue(), 15, 'Original value must remain 15');
  });

  it('clearing a bit that is already 0 leaves the number unchanged', function () {
    // 5 = 0101, clear bit 1 (already 0) -> still 5
    const five = bigInt(5);
    const cleared = clearBitImmutable(five, 1);
    assert.strictEqual(cleared.intValue(), 5, 'Number should stay 5');
    assert.strictEqual(five.intValue(), 5, 'Original number should stay 5');
  });

  it('clearing a bit beyond the current length does not change the value', function () {
    // 5 = 0101, clear bit 10 (far beyond current size) -> still 5
    const five = bigInt(5);
    const cleared = clearBitImmutable(five, 10);
    assert.strictEqual(cleared.intValue(), 5, 'Clearing high bit should not affect value');
    assert.strictEqual(five.intValue(), 5, 'Original value should remain unchanged');
  });

  it('multiple clearBit calls can be chained to clear several bits', function () {
    // Start with 31 (11111), clear bits 0, 2, 4 -> should become 10 (01010)
    const thirtyOne = bigInt(31);
    const step1 = clearBitImmutable(thirtyOne, 0); // 11110 (30)
    const step2 = clearBitImmutable(step1, 2);    // 11010 (26)
    const step3 = clearBitImmutable(step2, 4);    // 01010 (10)
    assert.strictEqual(step3.intValue(), 10, 'Result after clearing bits 0,2,4 should be 10');
    // Ensure intermediate objects are independent
    assert.strictEqual(thirtyOne.intValue(), 31, 'Original should stay 31');
    assert.strictEqual(step1.intValue(), 30, 'After first clear should be 30');
    assert.strictEqual(step2.intValue(), 26, 'After second clear should be 26');
  });

  it('should match the expected results for all defined cases', function () {
    // -----------------------------------------------------------------
    // Test matrix – each entry contains:
    //   start   – initial BigInteger value,
    //   n       – bit index to clear,
    //   expected – integer value after clearing,
    //   description – human‑readable explanation (used only for
    //                 diagnostics when a test fails).
    // -----------------------------------------------------------------
    const cases = [
      {
        start: 21,
        n: 2,
        expected: 17,
        description: 'Clear bit 2 of 21 (10101) → 10001 (17)'
      },
      {
        start: 21,
        n: 1,
        expected: 21,
        description: 'Clear bit 1 of 21 (already 0) → unchanged (21)'
      },
      {
        start: 21,
        n: 10,
        expected: 21,
        description: 'Clear bit 10 (beyond length) → unchanged (21)'
      },
      {
        start: 21,
        n: -3,
        expected: 21,
        description: 'Clear negative bit index → no‑op, unchanged (21)'
      },
      {
        start: 0xFFFFFFFF, // 4294967295 (32 ones)
        n: 31,
        expected: 0x7FFFFFFF, // 2147483647
        description: 'Clear most‑significant bit of 0xFFFFFFFF → 0x7FFFFFFF'
      },
      {
        start: 1,
        n: 0,
        expected: 0,
        description: 'Clear LSB of 1 → 0'
      },
      {
        start: 0x10000005, // 268435461
        n: 28,
        expected: 5,
        description: 'Clear bit 28 of 0x10000005 → 5'
      },
      {
        start: 12345,
        n: 1000,
        expected: 12345,
        description: 'Clear far‑out‑of‑range bit → unchanged (12345)'
      },
      {
        start: 21,
        n: 2.7, // non‑integer, coerced to 2 by shift operator
        expected: 17,
        description: 'Non‑integer index coerced to 2, clear bit → 17'
      },
      {
        start: -1,
        n: 5,
        expected: -33,
        description: 'Clear bit 5 of -1 (subtract 32) → -33'
      }
    ];

    // Execute each case.
    cases.forEach(({ start, n, expected, description }) => {
      const original = bigInt(start);
      const result = clearBitImmutable(original, n);

      // Verify the returned value matches expectation.
      assert.strictEqual(
        result.intValue(),
        expected,
        `Result mismatch: ${description}. Expected ${expected}, got ${result.intValue()}`
      );

      // Verify the source object has not been mutated.
      // Use string comparison to avoid signed‑integer overflow issues.
      assert.strictEqual(
        original.toString(),
        bigInt(start).toString(),
        `Original mutated: ${description}. Expected original ${start}, got ${original.toString()}`
      );
    });
  });
});
