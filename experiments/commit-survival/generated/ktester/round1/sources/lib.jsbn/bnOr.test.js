const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that creates a `BigInteger` instance from a variety of test inputs.
 *
 * - `null` → returns `null` (used for negative test cases).
 * - `"new BigInteger(...)"` → parses the inner value as a **decimal string** and
 *   constructs a `BigInteger` from that string.  Passing a plain number to the
 *   constructor would trigger the `fromNumber` path which expects a random
 *   generator, leading to a `TypeError`.  Using the string form avoids that.
 * - any other value → interpreted as a decimal string (including leading `-`).
 *
 * @param {*} val The test‑case value.
 * @returns {node_forge.jsbn.BigInteger|null}
 */
function makeBigInt(val) {
  if (val === null) return null;

  // Support the literal "new BigInteger(...)" used in a couple of exception tests.
  const ctorMatch = typeof val === 'string' && val.match(/^new BigInteger\(([^)]+)\)$/);
  if (ctorMatch) {
    // Use the captured text as a decimal string; this works for both numbers and
    // quoted strings without invoking the `fromNumber` constructor path.
    const inner = ctorMatch[1].trim();
    return new node_forge.jsbn.BigInteger(inner, 10);
  }

  // Normal decimal string (may include a leading minus sign)
  return new node_forge.jsbn.BigInteger(String(val), 10);
}

describe('jsbn.BigInteger.prototype.or', function () {
  // Variables that will hold the objects used in each test
  let a, b, result;

  // Runs once before all tests in this suite
  before(function () {
    // No global setup required at the moment
  });

  // Runs before each individual test
  beforeEach(function () {
    // Initialise fresh BigInteger instances for a clean state
    // Using decimal strings for readability; the constructor accepts (value, radix)
    a = new node_forge.jsbn.BigInteger('12345', 10);
    b = new node_forge.jsbn.BigInteger('67890', 10);
  });

  // Runs after each individual test
  afterEach(function () {
    // Clear references to help garbage collection and avoid cross‑test contamination
    a = null;
    b = null;
    result = null;
  });

  // Runs once after all tests have finished
  after(function () {
    // No global teardown needed currently
  });

  it('should correctly compute bitwise OR for a variety of operands', function () {
    const cases = [
      {
        input: [{ parameter: 'this', value: '5' }, { parameter: 'a', value: '3' }],
        expected: '7',
        description: 'OR of two small positive integers (5 | 3 = 7).'
      },
      {
        input: [{ parameter: 'this', value: '4294967295' }, { parameter: 'a', value: '16711935' }],
        expected: '4294967295',
        description: 'Positive numbers of different bit‑lengths where the first operand already has all bits set.'
      },
      {
        input: [{ parameter: 'this', value: '-5' }, { parameter: 'a', value: '2' }],
        expected: '-5',
        description: 'Negative first operand OR a positive number; sign‑extension keeps the result negative.'
      },
      {
        input: [{ parameter: 'this', value: '2' }, { parameter: 'a', value: '-5' }],
        expected: '-5',
        description: 'Positive first operand OR a negative number; result is the negative operand.'
      },
      {
        input: [{ parameter: 'this', value: '-6' }, { parameter: 'a', value: '-9' }],
        expected: '-1',
        description: 'OR of two negative numbers results in ‑1 because all bits become 1.'
      },
      {
        input: [{ parameter: 'this', value: '0' }, { parameter: 'a', value: '12345' }],
        expected: '12345',
        description: 'Zero OR a positive number returns the positive operand.'
      },
      {
        input: [{ parameter: 'this', value: '12345' }, { parameter: 'a', value: '0' }],
        expected: '12345',
        description: 'Positive number OR zero returns the positive operand.'
      },
      {
        input: [{ parameter: 'this', value: '4294967296' }, { parameter: 'a', value: '4294967295' }],
        expected: '8589934591',
        description: 'OR across a word boundary (2^32 | (2^32‑1) = 0x1FFFFFFFF).'
      },
      {
        input: [{ parameter: 'this', value: '-4294967296' }, { parameter: 'a', value: '1' }],
        expected: '-4294967295',
        description: 'Negative large number OR a low‑order bit flips the least‑significant bit.'
      },
      {
        input: [{ parameter: 'this', value: '-1' }, { parameter: 'a', value: '-1' }],
        expected: '-1',
        description: 'OR of two ‑1 values (all bits set) stays ‑1.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const thisVal = makeBigInt(input[0].value);
      const aVal = makeBigInt(input[1].value);

      // Perform the operation
      const res = thisVal.or(aVal);

      // Verify the decimal string representation matches the expectation
      assert.strictEqual(
        res.toString(10),
        expected,
        `Failed: ${description} – expected ${expected}, got ${res.toString(10)}`
      );
    });
  });

  it('should throw TypeError when called with null operands or null this', function () {
    const cases = [
      {
        // this = new BigInteger(5), a = null
        input: [{ parameter: 'this', value: 'new BigInteger(5)' }, { parameter: 'a', value: null }],
        expected: 'TypeError',
        description: 'Calling bnOr with a null operand should throw a TypeError.'
      },
      {
        // this = null, a = new BigInteger(3)
        input: [{ parameter: 'this', value: null }, { parameter: 'a', value: 'new BigInteger(3)' }],
        expected: 'TypeError',
        description: 'Calling bnOr with a null `this` context should throw a TypeError.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const thisVal = makeBigInt(input[0].value);
      const aVal = makeBigInt(input[1].value);
      const fn = node_forge.jsbn.BigInteger.prototype.or;

      // The method is invoked via Function.prototype.call to control the `this` value.
      assert.throws(
        () => fn.call(thisVal, aVal),
        TypeError,
        `Failed: ${description} – expected TypeError`
      );
    });
  });
});
