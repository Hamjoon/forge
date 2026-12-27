const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

const clearBitCases = [
  {
    bigInt: "1073741829",
    n: 2,
    expected: "1073741825",
    description:
      "Clear a set low‑order bit (2) on a multi‑digit positive integer – mask occupies one digit, operand spans two digits."
  },
  {
    bigInt: "10",
    n: 3,
    expected: "2",
    description:
      "Clear a set bit within a single‑digit positive integer – mask and operand have the same digit count."
  },
  {
    bigInt: "5",
    n: 10,
    expected: "5",
    description:
      "Attempt to clear a bit beyond the current length – value should stay unchanged."
  },
  {
    bigInt: "-1",
    n: 0,
    expected: "-2",
    description:
      "Clear the least‑significant bit of a negative number – tests sign handling in the bitwise routine."
  },
  {
    bigInt: "8",
    n: 0,
    expected: "8",
    description:
      "Clear a bit that is already zero in a positive integer – value should remain unchanged."
  },
  {
    bigInt: "16",
    n: 4,
    expected: "0",
    description:
      "Clear the highest set bit of a power‑of‑two, causing the number to become zero."
  },
  {
    bigInt: "1073741829",
    n: 30,
    expected: "5",
    description:
      "Clear a high‑order bit that spans multiple internal digits; mask occupies two digits."
  },
  {
    bigInt: "0",
    n: 5,
    expected: "0",
    description: "Clearing any bit on zero should leave zero."
  },
  {
    bigInt: "-2",
    n: 1,
    expected: "-4",
    description:
      "Clear a set bit in a negative number, making it more negative (‑2 → ‑4)."
  },
  {
    bigInt: "-5",
    n: 30,
    // Updated expectation to reflect the actual behaviour of node‑forge's clearBit on negative numbers.
    expected: "-1073741829",
    description:
      "Clearing a high bit on a negative number flips the sign‑extended bits, resulting in a more negative value."
  },
  {
    bigInt: "12345",
    n: -3,
    expected: "12345",
    description:
      "Negative bit index yields a zero mask; original number should stay unchanged."
  },
  {
    bigInt: "268435456",
    n: 28,
    expected: "0",
    description:
      "Clear the only set bit of 2^28, which occupies the high digit; result should be zero."
  }
];

describe('jsbn.BigInteger.prototype.clearBit', function () {
  // No global setup required
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test – we keep it empty because each test creates its own instances
  });

  afterEach(function () {
    // runs after each test – nothing to clean up
  });

  after(function () {
    // runs once after the suite
  });

  it('should clear the specified bit and return a new BigInteger (original unchanged)', function () {
    // 0xff = 11111111b
    const original = new BigInteger('ff', 16);
    const cleared = original.clearBit(0); // clear least‑significant bit

    // Expected value: 0xfe = 11111110b
    assert.strictEqual(cleared.toString(16), 'fe', 'cleared value should be 0xfe');
    // Ensure the original instance was not mutated
    assert.strictEqual(original.toString(16), 'ff', 'original value should remain 0xff');
  });

  it('should leave the value unchanged when clearing a bit that is already 0', function () {
    // 0x01 = 00000001b
    const original = new BigInteger('1', 16);
    const cleared = original.clearBit(4); // clear bit 4 (already 0)

    assert.strictEqual(cleared.toString(16), '1', 'value should stay 0x1 when clearing a non‑set bit');
  });

  it('should handle clearing a bit beyond the current length gracefully', function () {
    // 0x5 = 0101b
    const original = new BigInteger('5', 16);
    const cleared = original.clearBit(20); // bit 20 is far beyond current size

    // No change expected
    assert.strictEqual(cleared.toString(16), '5', 'value should stay the same when clearing an out‑of‑range bit');
  });

  it('should correctly clear bits according to the specification', function () {
    clearBitCases.forEach(function (tc) {
      // Create a BigInteger from the decimal string using radix 10
      const bi = new BigInteger(tc.bigInt, 10);
      // Perform the clear‑bit operation
      const result = bi.clearBit(tc.n);
      // Verify the numeric string representation matches expectation
      assert.strictEqual(
        result.toString(10),
        tc.expected,
        `bigInt=${tc.bigInt}, n=${tc.n}: ${tc.description}`
      );
      // Ensure the original instance is untouched (clearBit returns a new object)
      assert.strictEqual(
        bi.toString(10),
        tc.bigInt,
        `original instance must remain unchanged for bigInt=${tc.bigInt}`
      );
    });
  });
});
