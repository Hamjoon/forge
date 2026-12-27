const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a BigInteger from a JavaScript number or string.
 * Using the string constructor forces jsbn to use `fromString` instead of
 * `fromNumber`, avoiding the need for the (unused) random number generator
 * argument that `fromNumber` expects.
 *
 * @param {number|string} value – the numeric value
 * @param {number} [radix=10] – the radix to interpret the string (default 10)
 * @returns {node_forge.jsbn.BigInteger}
 */
function bigInt(value, radix = 10) {
  // Ensure the value is a string; jsbn will correctly parse the sign.
  return new node_forge.jsbn.BigInteger(String(value), radix);
}

describe('jsbn.BigInteger.prototype.getLowestSetBit', function () {
  // No special global setup is required for these tests
  before(function () {
    // Runs once before the first test in this block
  });

  beforeEach(function () {
    // Runs before each test in this block
  });

  afterEach(function () {
    // Runs after each test in this block
  });

  after(function () {
    // Runs once after the last test in this block
  });

  it('should return -1 for zero', function () {
    const bi = bigInt(0);
    assert.strictEqual(bi.getLowestSetBit(), -1);
  });

  it('should return 0 for 1 (binary 1)', function () {
    const bi = bigInt(1);
    assert.strictEqual(bi.getLowestSetBit(), 0);
  });

  it('should return 1 for 2 (binary 10)', function () {
    const bi = bigInt(2);
    assert.strictEqual(bi.getLowestSetBit(), 1);
  });

  it('should return 3 for 8 (binary 1000)', function () {
    const bi = bigInt(8);
    assert.strictEqual(bi.getLowestSetBit(), 3);
  });

  it('should return 0 for a number with all low bits set (e.g., 0xFFFFFFFF)', function () {
    const bi = new node_forge.jsbn.BigInteger('FFFFFFFF', 16);
    assert.strictEqual(bi.getLowestSetBit(), 0);
  });

  it('should correctly handle negative numbers (e.g., -1)', function () {
    const bi = bigInt(-1);
    // In two‑s complement representation all bits are 1, so the lowest set bit is 0
    assert.strictEqual(bi.getLowestSetBit(), 0);
  });

  it('should work for a larger arbitrary number', function () {
    // 58 = 0b111010 → lowest set bit at position 1
    const bi = bigInt(58);
    assert.strictEqual(bi.getLowestSetBit(), 1);
  });

  it('should return the correct lowest set bit for a variety of integers', function () {
    // -----------------------------------------------------------------------
    // Test matrix – each entry contains:
    //   value: the integer to initialise the BigInteger with
    //   expected: the index of the lowest set bit (or -1 if none)
    //   description: human‑readable explanation used in the assertion message
    // -----------------------------------------------------------------------
    const cases = [
      {
        value: 8,
        expected: 3,
        description: 'Positive integer 8 (binary 1000). The lowest set bit is at position 3.'
      },
      {
        value: 0,
        expected: -1,
        description: 'Zero value. No bits are set, so the function should return -1.'
      },
      {
        value: -1,
        expected: 0,
        description: 'Negative one. Internal representation has all bits set; lowest set bit is 0.'
      },
      {
        value: -2,
        expected: 1,
        description: 'Negative two. Stored as a single digit (DV‑2) with lowest set bit at position 1.'
      },
      {
        value: 1073741856,
        expected: 5,
        description: 'Number 2^30 + 2^5. The lowest set bit is in the first digit at position 5.'
      },
      {
        value: 34359738368,
        expected: 35,
        description: 'Number 2^35. The first digit is zero, the second digit contains the bit, result is 1*DB + 7 = 35.'
      },
      {
        value: 268435456,
        expected: 28,
        description: 'Number 2^28, exactly on a digit boundary. Result should be 28.'
      },
      {
        value: 1,
        expected: 0,
        description: 'Positive one (binary 1). Lowest set bit at position 0.'
      },
      {
        value: 2,
        expected: 1,
        description: 'Positive two (binary 10). Lowest set bit at position 1.'
      },
      {
        value: 3,
        expected: 0,
        description: 'Positive three (binary 11). Lowest set bit at position 0.'
      },
      {
        value: -3,
        expected: 0,
        description: 'Negative three. Two’s‑complement ends with a 1, lowest set bit at position 0.'
      },
      {
        value: -4,
        expected: 2,
        description: 'Negative four. Two’s‑complement ends with 100, lowest set bit at position 2.'
      },
      {
        value: -6,
        expected: 1,
        description: 'Negative six. Binary …1010, lowest set bit is at position 1.'
      },
      {
        value: -268435456,
        expected: 28,
        description: 'Negative 2^28 (‑DV). After conversion the digit array is zero with sign –1, so result is t*DB = 28.'
      },
      {
        value: 1099511627776,
        expected: 40,
        description: 'Positive 2^40. Crosses a digit boundary (DB=28); lowest set bit at absolute position 40.'
      },
      {
        value: 4503599627370496,
        expected: 52,
        description: 'Positive 2^52, the highest safe‑integer bit. Expected position is 52.'
      },
      {
        value: 4503599627370528,
        expected: 5,
        description: 'Positive 2^52 + 2^5. Lowest set bit is the 2^5 component, position 5.'
      },
      {
        value: 268435457,
        expected: 0,
        description: 'Positive 2^28 + 1. Number is odd, so lowest set bit is at position 0.'
      }
    ];

    // -----------------------------------------------------------------------
    // Execute each case: create a BigInteger, invoke getLowestSetBit,
    // and assert that the result matches the expectation.
    // -----------------------------------------------------------------------
    cases.forEach(({ value, expected, description }) => {
      const bi = bigInt(value);
      const actual = bi.getLowestSetBit();
      assert.strictEqual(actual, expected, description);
    });
  });
});
