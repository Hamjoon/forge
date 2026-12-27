const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.fromRadix', function () {
  // Holds the instance under test
  let bigInt;

  // Runs once before the whole suite
  before(function () {
    // Verify that the jsbn namespace and the constructor are available
    assert.ok(node_forge.jsbn, 'node_forge.jsbn should be defined');
    assert.ok(node_forge.jsbn.BigInteger, 'node_forge.jsbn.BigInteger should be defined');
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh BigInteger instance for isolation
    bigInt = new node_forge.jsbn.BigInteger();
  });

  // Runs after each individual test
  afterEach(function () {
    // Release the reference – helps garbage collection in long suites
    bigInt = null;
  });

  // Test cases for fromRadix
  const testCases = [
    {
      description: 'parses a decimal string correctly',
      input: [{ value: '12345' }, { value: null }], // radix null defaults to 10
      expected: '12345'
    },
    {
      description: 'parses a hexadecimal string correctly',
      input: [{ value: 'ff' }, { value: 16 }],
      expected: '255'
    },
    {
      description: 'parses a binary string correctly',
      input: [{ value: '1010' }, { value: 2 }],
      expected: '10'
    },
    {
      description: 'parses a base‑36 string correctly',
      input: [{ value: 'z' }, { value: 36 }],
      expected: '35'
    },
    {
      description: 'parses a negative decimal string correctly',
      input: [{ value: '-42' }, { value: null }],
      expected: '-42'
    }
  ];

  // Dynamically create a test for each case
  testCases.forEach(function (tc) {
    it(tc.description, function () {
      const s = tc.input[0].value;
      const b = tc.input[1].value; // may be null (defaults to 10)
      // Call the method directly on the instance
      bigInt.fromRadix(s, b);
      // Verify the decimal string representation matches expectation
      assert.strictEqual(bigInt.toString(), tc.expected);
    });
  });
});
