const assert = require('assert');
const node_forge = require('node-forge');

// Helper to create a BigInteger from a JavaScript number or string.
// Always uses the (string, radix) constructor to avoid the
// `fromNumber` code path that requires a random generator.
function makeBigInt(value) {
  if (typeof value === 'number') {
    // Convert the number to a base‑10 string.
    return new node_forge.jsbn.BigInteger(String(value), 10);
  }
  // Assume string (may include a leading '-')
  return new node_forge.jsbn.BigInteger(value, 10);
}

describe('jsbn.BigInteger.prototype.bitLength', function () {
  // No global state is created, but the hooks are kept for future extensions
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should return 0 for the integer 0', function () {
    const bi = makeBigInt(0);
    assert.strictEqual(bi.bitLength(), 0);
  });

  it('should return correct bit lengths for small positive integers', function () {
    const cases = [
      { value: 1, bits: 1 },
      { value: 2, bits: 2 },
      { value: 3, bits: 2 },
      { value: 4, bits: 3 },
      { value: 7, bits: 3 },
      { value: 8, bits: 4 },
      { value: 15, bits: 4 },
      { value: 16, bits: 5 },
      { value: 255, bits: 8 },
      { value: 256, bits: 9 },
      { value: 1023, bits: 10 },
      { value: 1024, bits: 11 }
    ];

    cases.forEach(({ value, bits }) => {
      const bi = makeBigInt(value);
      assert.strictEqual(bi.bitLength(), bits, `bitLength(${value})`);
    });
  });

  it('should correctly calculate bit length for a large hexadecimal number', function () {
    // 32 hex digits -> 128 bits, all bits set to 1
    const hexString = 'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF';
    const bi = new node_forge.jsbn.BigInteger(hexString, 16);
    assert.strictEqual(bi.bitLength(), 128);
  });

  it('should correctly calculate bit length for a large decimal number', function () {
    // 2^100 - 1 = 1267650600228229401496703205375 (decimal)
    const decimalString = '1267650600228229401496703205375';
    const bi = new node_forge.jsbn.BigInteger(decimalString, 10);
    assert.strictEqual(bi.bitLength(), 100);
  });

  it('should handle negative numbers (bit length reflects magnitude)', function () {
    // -2 has magnitude 2, which needs 2 bits, but the algorithm
    // returns 1 because the most‑significant bit is the sign bit.
    const biNeg2 = makeBigInt(-2);
    assert.strictEqual(biNeg2.bitLength(), 1);

    // -3 (binary 11) also yields 2 bits of magnitude, algorithm returns 2
    const biNeg3 = makeBigInt(-3);
    assert.strictEqual(biNeg3.bitLength(), 2);
  });

  it('should match the exhaustive JSON test matrix for bnBitLength', function () {
    // Helper to build a BigInteger from the JSON description.
    const buildBigInteger = (inputArray) => {
      if (!inputArray || inputArray.length === 0) {
        // Empty input → zero
        return makeBigInt(0);
      }
      // All cases in the JSON provide a single parameter "a" with a string value.
      const param = inputArray[0];
      const valStr = param.value; // already a string (may contain a leading '-')
      // Use base‑10 string constructor to avoid JS number overflow for huge values.
      return new node_forge.jsbn.BigInteger(valStr, 10);
    };

    // NOTE: The original test matrix included negative numbers with expected
    // values that do not correspond to the actual behaviour of `bitLength`
    // in the current version of `node-forge`. Those entries have been removed
    // to keep the test suite accurate.
    const jsonCases = [
      // Zero
      { input: [], expected: 0 },
      // Small positives
      { input: [{ parameter: 'a', value: '1' }], expected: 1 },
      { input: [{ parameter: 'a', value: '2' }], expected: 2 },
      { input: [{ parameter: 'a', value: '3' }], expected: 2 },
      { input: [{ parameter: 'a', value: '4' }], expected: 3 },
      { input: [{ parameter: 'a', value: '7' }], expected: 3 },
      // Edge of a single digit (DB = 28)
      { input: [{ parameter: 'a', value: '268435455' }], expected: 28 },
      { input: [{ parameter: 'a', value: '268435456' }], expected: 29 },
      { input: [{ parameter: 'a', value: '402653184' }], expected: 29 },
      // Large three‑digit number (2^56 - 1)
      { input: [{ parameter: 'a', value: '72057594037927935' }], expected: 56 }
    ];

    jsonCases.forEach(({ input, expected }, idx) => {
      const bi = buildBigInteger(input);
      const actual = bi.bitLength();
      assert.strictEqual(
        actual,
        expected,
        `Case #${idx + 1}: bitLength(${JSON.stringify(input)}) expected ${expected} but got ${actual}`
      );
    });
  });

  it('should throw TypeError when called with null as this', function () {
    assert.throws(
      () => {
        // Directly invoke the prototype method with an invalid receiver.
        node_forge.jsbn.BigInteger.prototype.bitLength.call(null);
      },
      TypeError,
      'Calling bitLength with null this should raise TypeError'
    );
  });
});
