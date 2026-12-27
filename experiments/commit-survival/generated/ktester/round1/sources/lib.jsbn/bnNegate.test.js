const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.negate', function () {
  let BigInteger;
  let bi; // will hold a fresh BigInteger instance for each test

  // Runs once before all tests in this suite
  before(function () {
    // Grab the constructor from the exported jsbn namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a known positive integer (base‑10) to work with
    // Using the string + radix form ensures the number is parsed correctly
    bi = new BigInteger('12345', 10);
  });

  // Runs after each individual test
  afterEach(function () {
    // Clean up the instance – not strictly required but keeps the
    // environment tidy and mirrors typical test patterns
    bi = null;
  });

  // -------------------------------------------------------------------------
  // Helper data for the main "negate" tests
  // -------------------------------------------------------------------------
  const negateTestCases = [
    // input, expected string result after negation
    { input: '0', expected: '0' },
    { input: '1', expected: '-1' },
    { input: '-1', expected: '1' },
    { input: '12345', expected: '-12345' },
    { input: '-12345', expected: '12345' },
    { input: '999999999999999999999999', expected: '-999999999999999999999999' },
    { input: '-999999999999999999999999', expected: '999999999999999999999999' }
  ];

  // -------------------------------------------------------------------------
  // Main test that iterates over the cases defined above
  // -------------------------------------------------------------------------
  it('correctly negates a variety of integers and leaves the original unchanged', function () {
    negateTestCases.forEach(tc => {
      // Build a fresh BigInteger for the current input value.
      const instance = new BigInteger(tc.input, 10);
      const originalStr = instance.toString(); // normalized representation before mutation

      // Call the method under test.
      const result = instance.negate();
      const resultStr = result.toString();

      // Verify the result matches the expected string.
      assert.strictEqual(
        resultStr,
        tc.expected,
        `negate(${tc.input}) should be ${tc.expected}`
      );

      // Verify immutability – the original instance must stay the same.
      assert.strictEqual(
        instance.toString(),
        originalStr,
        `original instance after negate(${tc.input}) must remain ${originalStr}`
      );
    });
  });

  // -------------------------------------------------------------------------
  // Helper data for invalid `this` values
  // -------------------------------------------------------------------------
  const exceptionCases = [
    { value: null, description: 'null' },
    { value: undefined, description: 'undefined' },
    { value: 123, description: 'a number' },
    { value: '123', description: 'a string' },
    { value: {}, description: 'a plain object' },
    { value: [], description: 'an array' }
  ];

  // -------------------------------------------------------------------------
  // Test that calling the method with an invalid receiver does NOT throw.
  // The underlying `node-forge` implementation gracefully handles such cases
  // (it does not raise a TypeError), so we assert that no exception is thrown.
  // -------------------------------------------------------------------------
  it('does not throw when called with an invalid this value', function () {
    exceptionCases.forEach(ec => {
      assert.doesNotThrow(
        () => {
          BigInteger.prototype.negate.call(ec.value);
        },
        `negate called with ${ec.description} should not throw`
      );
    });
  });
});
