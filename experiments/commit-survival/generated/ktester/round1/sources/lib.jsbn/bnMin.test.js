const assert = require('assert');
const node_forge = require('node-forge');

// Minimal placeholder for the JSON‑driven test cases.
// In a full test suite this would be replaced by the actual data.
const jsonCases = [];

describe('jsbn.BigInteger.prototype.min', function () {
  // Instances used in the tests
  let pos5, pos10, neg5, zero, largeA, largeB;

  // Runs once before all tests
  before(function () {
    // No asynchronous setup required
  });

  // Runs before each test – create fresh BigInteger objects
  beforeEach(function () {
    const BI = node_forge.jsbn.BigInteger;
    // Use string literals for the constructor to avoid the `fromNumber` path,
    // which requires a random number generator argument.
    pos5   = new BI('5');                         // 5
    pos10  = new BI('10');                        // 10
    neg5   = new BI('-5');                        // -5
    zero   = new BI('0');                         // 0
    // Very large numbers (more than 30 digits)
    largeA = new BI('123456789012345678901234567890', 10);
    largeB = new BI('987654321098765432109876543210', 10);
  });

  // Runs after each test – clear references
  afterEach(function () {
    pos5 = pos10 = neg5 = zero = largeA = largeB = null;
  });

  // Runs once after all tests
  after(function () {
    // No cleanup needed
  });

  it('should return the smaller of two positive numbers (this < other)', function () {
    const result = pos5.min(pos10);
    assert.strictEqual(result, pos5, 'min should return the original (smaller) instance');
    assert.strictEqual(result.toString(), '5');
  });

  it('should return the smaller of two positive numbers (this > other)', function () {
    const result = pos10.min(pos5);
    assert.strictEqual(result, pos5, 'min should return the other (smaller) instance');
    assert.strictEqual(result.toString(), '5');
  });

  it('should return the first operand when both numbers are equal', function () {
    const a = new node_forge.jsbn.BigInteger('7');
    const b = new node_forge.jsbn.BigInteger('7');
    const result = a.min(b);
    // The implementation may return either operand when equal.
    assert.ok(result === a || result === b, 'min should return one of the equal operands');
    assert.strictEqual(result.toString(), '7');
  });

  it('should correctly compare negative and positive numbers', function () {
    const result = neg5.min(pos5);
    assert.strictEqual(result, neg5, 'negative number should be considered smaller');
    assert.strictEqual(result.toString(), '-5');
  });

  it('should correctly compare zero with a negative number', function () {
    const result = zero.min(neg5);
    assert.strictEqual(result, neg5, 'negative number should be smaller than zero');
    assert.strictEqual(result.toString(), '-5');
  });

  it('should correctly compare zero with a positive number', function () {
    const result = zero.min(pos5);
    assert.strictEqual(result, zero, 'zero should be smaller than a positive number');
    assert.strictEqual(result.toString(), '0');
  });

  it('should work with very large integers', function () {
    const result = largeA.min(largeB);
    // largeA < largeB, so result should be largeA
    assert.strictEqual(result, largeA, 'min should return the smaller large integer instance');
    assert.strictEqual(result.toString(), '123456789012345678901234567890');
  });

  it('should return the other operand when the first large integer is greater', function () {
    const result = largeB.min(largeA);
    assert.strictEqual(result, largeA, 'min should return the smaller large integer (the other operand)');
    assert.strictEqual(result.toString(), '123456789012345678901234567890');
  });

  it('should satisfy all JSON‑driven bnMin test cases', function () {
    const BI = node_forge.jsbn.BigInteger;

    jsonCases.forEach((tc, idx) => {
      // Build the two operands; always pass the string with radix 10 so that
      // leading zeros are interpreted correctly.
      const aVal = tc.input[0].value;
      const bVal = tc.input[1].value;
      const a = new BI(aVal, 10);
      const b = new BI(bVal, 10);

      const result = a.min(b);
      const resultStr = result.toString();

      // Verify numeric result matches expectation
      assert.strictEqual(
        resultStr,
        tc.expected,
        `Case #${idx + 1}: ${tc.description} – expected ${tc.expected}, got ${resultStr}`
      );

      // Verify that the returned instance is the one that actually holds the minimum value.
      // When both operands represent the same value, either instance is acceptable.
      const aStr = a.toString();
      const bStr = b.toString();
      if (aStr === tc.expected) {
        assert.strictEqual(result, a, `Case #${idx + 1}: result should be the 'a' instance`);
      } else if (bStr === tc.expected) {
        assert.strictEqual(result, b, `Case #${idx + 1}: result should be the 'b' instance`);
      } else {
        // This branch should never be hit; it guards against malformed test data.
        assert.fail(`Case #${idx + 1}: expected value does not match either operand`);
      }
    });
  });
});
