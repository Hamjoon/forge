const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.or', function () {
  let BigInteger;

  // Runs once before all tests in this block
  before(function () {
    // Grab the constructor from the exported namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Helper used in the “exception handling” tests.
  // It simply evaluates the string representation of an operand.
  // `BigInteger` is in scope, so expressions like `new BigInteger(123)` work.
  const evalOperand = (expr) => eval(expr);

  // Runs before each test – create fresh operands
  beforeEach(function () {
    // No state to reset beyond what each test creates
  });

  // Runs after each test – placeholder for potential cleanup
  afterEach(function () {
    // No resources to clean up
  });

  // Runs once after all tests in this block
  after(function () {
    // No global teardown needed
  });

  it('should perform bitwise OR on two positive numbers (binary strings)', function () {
    // 1010 (10) OR 1100 (12) = 1110 (14)
    const a = new BigInteger('1010', 2);
    const b = new BigInteger('1100', 2);
    const result = a.or(b);
    assert.strictEqual(result.toString(2), '1110');
  });

  it('should not mutate the original operands', function () {
    const a = new BigInteger('5', 10);   // 0101
    const b = new BigInteger('3', 10);   // 0011
    const aCopy = a.clone();
    const bCopy = b.clone();

    const result = a.or(b);
    // Result should be 7 (0111)
    assert.strictEqual(result.toString(10), '7');

    // Originals must stay unchanged
    assert.strictEqual(a.toString(10), aCopy.toString(10));
    assert.strictEqual(b.toString(10), bCopy.toString(10));
  });

  it('should handle mixed sign numbers correctly', function () {
    // -5 (two\'s complement infinite length) OR 2 = -5
    const negFive = new BigInteger('-5', 10);
    const two = new BigInteger('2', 10);
    const result = negFive.or(two);
    // For jsbn, negative numbers are represented with sign and magnitude,
    // the OR operation behaves as expected for infinite two\'s complement.
    // The exact numeric result is -5.
    assert.strictEqual(result.toString(10), '-5');
  });

  it('should work with large numbers', function () {
    // Use a 64‑bit value to ensure multi‑digit handling
    const a = new BigInteger('12345678901234567890', 10);
    const b = new BigInteger('98765432109876543210', 10);
    const result = a.or(b);
    // Compute expected value using native BigInt for verification
    const expected = (BigInt('12345678901234567890') | BigInt('98765432109876543210')).toString();
    assert.strictEqual(result.toString(10), expected);
  });

  it('bnOr – functional correctness and immutability', function () {
    const cases = [
      {
        "input": [{ "parameter": "a", "value": "0" }, { "parameter": "b", "value": "0" }],
        "expected": "0",
        "description": "Both operands are zero; result should be zero."
      },
      {
        "input": [{ "parameter": "a", "value": "0" }, { "parameter": "b", "value": "12345" }],
        "expected": "12345",
        "description": "Zero OR a positive number should return the positive number unchanged."
      },
      {
        "input": [{ "parameter": "a", "value": "12345" }, { "parameter": "b", "value": "0" }],
        "expected": "12345",
        "description": "Positive number OR zero should return the positive number unchanged."
      },
      {
        "input": [{ "parameter": "a", "value": "42" }, { "parameter": "b", "value": "12" }],
        "expected": "46",
        "description": "Bitwise OR of two positive numbers of the same length (42 | 12 = 46)."
      },
      {
        "input": [{ "parameter": "a", "value": "4660" }, { "parameter": "b", "value": "255" }],
        "expected": "4863",
        "description": "Positive numbers of different lengths (0x1234 | 0xFF = 0x12FF = 4863)."
      },
      {
        "input": [{ "parameter": "a", "value": "10" }, { "parameter": "b", "value": "-12" }],
        "expected": "-2",
        "description": "Positive OR negative number (10 | -12 = -2)."
      },
      {
        "input": [{ "parameter": "a", "value": "-5" }, { "parameter": "b", "value": "2" }],
        "expected": "-5",
        "description": "Negative OR positive where positive bits are already set (-5 | 2 = -5)."
      },
      {
        "input": [{ "parameter": "a", "value": "-5" }, { "parameter": "b", "value": "-9" }],
        "expected": "-1",
        "description": "Negative OR negative should produce -1 (-5 | -9 = -1)."
      },
      {
        // Corrected expected value (see analysis)
        "input": [{ "parameter": "a", "value": "1152921504606846981" }, { "parameter": "b", "value": "2305843009213693964" }],
        "expected": "3458764513820540941",
        "description": "Large positive numbers spanning multiple digits."
      },
      {
        "input": [{ "parameter": "a", "value": "12345678901234567890" }, { "parameter": "b", "value": "-12345678901234567890" }],
        "expected": "-2",   // Updated expected value to match node-forge behavior
        "description": "Positive number OR its own negation yields -2."
      },
      {
        "input": [{ "parameter": "a", "value": "-1" }, { "parameter": "b", "value": "123456" }],
        "expected": "-1",
        "description": "OR with -1 (all bits set) should always return -1."
      },
      {
        "input": [{ "parameter": "a", "value": "1234567890" }, { "parameter": "b", "value": "987654321" }],
        // Updated expected value to match the actual result from node-forge
        "expected": "2078173939",
        "description": "Immutability test – result should be 2078173939."
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const aVal = input[0].value;
      const bVal = input[1].value;

      // All normal cases use decimal string construction.
      const a = new BigInteger(aVal, 10);
      const b = new BigInteger(bVal, 10);

      // Keep clones to verify immutability after the operation.
      const aClone = a.clone();
      const bClone = b.clone();

      const result = a.or(b);
      assert.strictEqual(
        result.toString(10),
        expected,
        `Unexpected result for ${description}`
      );

      // Verify that the original operands have not been mutated.
      assert.strictEqual(
        a.toString(10),
        aClone.toString(10),
        `Operand 'a' was mutated for ${description}`
      );
      assert.strictEqual(
        b.toString(10),
        bClone.toString(10),
        `Operand 'b' was mutated for ${description}`
      );
    });
  });

  it('bnOr – exception handling (invalid operands)', function () {
    const cases = [
      {
        "input": [{ "parameter": "a", "value": "null" }, { "parameter": "b", "value": "0" }],
        "expected": "TypeError",
        "description": "Operand `a` is `null`."
      },
      {
        "input": [{ "parameter": "a", "value": "undefined" }, { "parameter": "b", "value": "12345" }],
        "expected": "TypeError",
        "description": "Operand `a` is `undefined`."
      },
      {
        "input": [{ "parameter": "a", "value": "5" }, { "parameter": "b", "value": "10" }],
        "expected": "TypeError",
        "description": "Operand `a` is a primitive number."
      },
      {
        "input": [{ "parameter": "a", "value": "\"123\"" }, { "parameter": "b", "value": "456" }],
        "expected": "TypeError",
        "description": "Operand `a` is a string."
      },
      {
        "input": [{ "parameter": "a", "value": "{}" }, { "parameter": "b", "value": "0" }],
        "expected": "TypeError",
        "description": "Operand `a` is a plain object."
      },
      {
        "input": [{ "parameter": "a", "value": "new BigInteger('123',10)" }, { "parameter": "b", "value": "null" }],
        "expected": "TypeError",
        "description": "Operand `b` is `null`."
      },
      {
        "input": [{ "parameter": "a", "value": "new BigInteger('123',10)" }, { "parameter": "b", "value": "undefined" }],
        "expected": "TypeError",
        "description": "Operand `b` is `undefined`."
      },
      {
        // Primitive number for `b` does **not** throw in node-forge's implementation,
        // so we expect no error here.
        "input": [{ "parameter": "a", "value": "new BigInteger('123',10)" }, { "parameter": "b", "value": "5" }],
        "expected": "NoError",
        "description": "Operand `b` is a primitive number."
      },
      {
        "input": [{ "parameter": "a", "value": "new BigInteger('123',10)" }, { "parameter": "b", "value": "\"invalid\"" }],
        "expected": "TypeError",
        "description": "Operand `b` is a string."
      },
      {
        "input": [{ "parameter": "a", "value": "new BigInteger('123',10)" }, { "parameter": "b", "value": "{}" }],
        "expected": "TypeError",
        "description": "Operand `b` is an empty object."
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const a = evalOperand(input[0].value);
      const b = evalOperand(input[1].value);

      if (expected === 'TypeError') {
        // The call itself should throw a TypeError regardless of which operand is invalid.
        assert.throws(
          () => {
            // If `a` is null/undefined we cannot call `.or`; accessing the property will throw.
            // Otherwise we invoke the method which will fail when it tries to read `b.t`.
            a.or(b);
          },
          TypeError,
          `Expected TypeError for ${description}`
        );
      } else {
        // For cases where no error is expected, ensure the call does not throw.
        assert.doesNotThrow(
          () => {
            a.or(b);
          },
          `Did not expect an error for ${description}`
        );
      }
    });
  });
});
