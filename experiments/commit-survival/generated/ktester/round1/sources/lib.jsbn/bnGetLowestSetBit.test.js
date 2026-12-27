const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.getLowestSetBit', function () {
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Grab the constructor from the exported jsbn namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // ----- Test cases ---------------------------------------------------------

  it('should return -1 for zero', function () {
    const bi = new BigInteger('0', 10);
    assert.strictEqual(bi.getLowestSetBit(), -1);
  });

  it('should return correct index for positive powers of two', function () {
    const tests = [
      { value: 1, expected: 0 },
      { value: 2, expected: 1 },
      { value: 4, expected: 2 },
      { value: 8, expected: 3 },
      { value: 16, expected: 4 }
    ];
    tests.forEach(t => {
      const bi = new BigInteger(t.value.toString(), 10);
      assert.strictEqual(
        bi.getLowestSetBit(),
        t.expected,
        `value ${t.value} should have lowest set bit ${t.expected}`
      );
    });
  });

  it('should return correct index for arbitrary positive numbers', function () {
    const tests = [
      { value: 10, expected: 1 }, // 1010₂
      { value: 18, expected: 1 }, // 10010₂
      { value: 20, expected: 2 }, // 10100₂
      { value: 37, expected: 0 }  // 100101₂
    ];
    tests.forEach(t => {
      const bi = new BigInteger(t.value.toString(), 10);
      assert.strictEqual(
        bi.getLowestSetBit(),
        t.expected,
        `value ${t.value} should have lowest set bit ${t.expected}`
      );
    });
  });

  it('should handle negative numbers correctly', function () {
    // -1 is represented with t = 0, s = -1 → lowest set bit = 0
    const negOne = new BigInteger((-1).toString(), 10);
    assert.strictEqual(negOne.getLowestSetBit(), 0);

    // -2 = -(10₂) → binary ...1110₂ → lowest set bit = 1
    const negTwo = new BigInteger((-2).toString(), 10);
    assert.strictEqual(negTwo.getLowestSetBit(), 1);

    // -8 = -(1000₂) → binary ...1000₂ (two’s complement) → lowest set bit = 3
    const negEight = new BigInteger((-8).toString(), 10);
    assert.strictEqual(negEight.getLowestSetBit(), 3);
  });

  it('bnGetLowestSetBit – normal cases (zero, powers of two, arbitrary positives)', function () {
    const cases = [
      // zero
      { value: 0, expected: -1, description: 'zero should return -1' },

      // single‑digit powers of two
      { value: 1, expected: 0, description: '1 (2⁰) → bit 0' },
      { value: 2, expected: 1, description: '2 (2¹) → bit 1' },
      { value: 4, expected: 2, description: '4 (2²) → bit 2' },
      { value: 8, expected: 3, description: '8 (2³) → bit 3' },
      { value: 16, expected: 4, description: '16 (2⁴) → bit 4' },

      // arbitrary positive numbers
      { value: 10, expected: 1, description: '10 (1010₂) → bit 1' },
      { value: 18, expected: 1, description: '18 (10010₂) → bit 1' },
      { value: 20, expected: 2, description: '20 (10100₂) → bit 2' },
      { value: 37, expected: 0, description: '37 (100101₂) → bit 0' }
    ];

    cases.forEach(test => {
      const bi = new BigInteger(test.value.toString(), 10);
      const actual = bi.getLowestSetBit();
      assert.strictEqual(
        actual,
        test.expected,
        `${test.description}: expected ${test.expected}, got ${actual}`
      );
    });
  });

  it('bnGetLowestSetBit – negative numbers', function () {
    const negCases = [
      { value: -1, expected: 0, description: '-1 → lowest set bit 0' },
      { value: -2, expected: 1, description: '-2 → lowest set bit 1' },
      { value: -8, expected: 3, description: '-8 → lowest set bit 3' }
    ];

    negCases.forEach(test => {
      const bi = new BigInteger(test.value.toString(), 10);
      const actual = bi.getLowestSetBit();
      assert.strictEqual(
        actual,
        test.expected,
        `${test.description}: expected ${test.expected}, got ${actual}`
      );
    });
  });

  it('bnGetLowestSetBit_exception – should throw TypeError when data is missing', function () {
    // Create a valid BigInteger first, then deliberately corrupt its internals.
    const corrupted = new BigInteger('1', 10);
    // Simulate the broken state described in the JSON test case:
    //   t = 1 (pretending there is one digit) but data is undefined.
    corrupted.t = 1;
    delete corrupted.data; // removes the array, causing a TypeError on access

    // The method accesses this.data[i]; with data undefined it throws.
    assert.throws(
      () => corrupted.getLowestSetBit(),
      TypeError,
      'Expected TypeError when accessing undefined data array'
    );
  });
});
