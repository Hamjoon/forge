const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.divide', function () {
  // Helper to create a BigInteger from a native BigInt for expected values
  function expectedQuotient(bigIntDividend, bigIntDivisor) {
    // BigInt division already truncates toward zero, matching jsbn behavior
    return bigIntDividend / bigIntDivisor;
  }

  // Test cases for the “wide range” test
  const divisionCases = [
    {
      dividend: '0',
      divisor: '1',
      expected: '0',
      description: 'zero dividend'
    },
    {
      dividend: '7',
      divisor: '3',
      expected: '2',
      description: 'positive small numbers'
    },
    {
      dividend: '-7',
      divisor: '3',
      expected: '-2',
      description: 'negative dividend, positive divisor'
    },
    {
      dividend: '10',
      divisor: '-3',
      expected: '-3',
      description: 'positive dividend, negative divisor'
    },
    {
      dividend: '123456789012345678901234567890',
      divisor: '12345678901234567890',
      expected: expectedQuotient(
        123456789012345678901234567890n,
        12345678901234567890n
      ).toString(),
      description: 'very large numbers'
    }
  ];

  // Instances used in the individual tests
  let posA, posB, negA, smallA, largeA, largeB;

  before(function () {
    // No global setup needed beyond requiring the library
  });

  beforeEach(function () {
    // Positive numbers
    posA = new node_forge.jsbn.BigInteger('10'); // 10
    posB = new node_forge.jsbn.BigInteger('2');  // 2

    // Negative dividend
    negA = new node_forge.jsbn.BigInteger('-20'); // -20

    // Dividend smaller than divisor
    smallA = new node_forge.jsbn.BigInteger('5'); // 5

    // Very large numbers (beyond Number safe range)
    largeA = new node_forge.jsbn.BigInteger('123456789012345678901234567890');
    largeB = new node_forge.jsbn.BigInteger('12345678901234567890');
  });

  afterEach(function () {
    // Clean up references – not strictly required but keeps the test tidy
    posA = posB = negA = smallA = largeA = largeB = null;
  });

  after(function () {
    // No teardown needed
  });

  it('should divide two positive integers correctly', function () {
    const q = posA.divide(posB); // 10 / 2 = 5
    assert.strictEqual(q.toString(), '5');
    // original numbers must stay unchanged
    assert.strictEqual(posA.toString(), '10');
    assert.strictEqual(posB.toString(), '2');
  });

  it('should return zero when dividend is smaller than divisor', function () {
    // Use a divisor larger than the dividend (5 / 10 = 0)
    const q = smallA.divide(posA);
    assert.strictEqual(q.toString(), '0');
  });

  it('should handle division with very large numbers', function () {
    // Compute expected quotient using native BigInt for reliability
    const expected = expectedQuotient(
      123456789012345678901234567890n,
      12345678901234567890n
    );
    const q = largeA.divide(largeB);
    assert.strictEqual(q.toString(), expected.toString());
  });

  it('should correctly divide a negative dividend (truncating toward zero)', function () {
    const divisor = new node_forge.jsbn.BigInteger('3');
    const q = negA.divide(divisor); // -20 / 3 => -6 (truncates toward zero)
    assert.strictEqual(q.toString(), '-6');
  });

  it('should not modify the original dividend after division', function () {
    const original = new node_forge.jsbn.BigInteger('100');
    const copyBefore = original.toString();
    const divisor = new node_forge.jsbn.BigInteger('7');
    original.divide(divisor);
    assert.strictEqual(original.toString(), copyBefore, 'original object mutated');
  });

  it('should compute integer division correctly for a wide range of inputs', function () {
    divisionCases.forEach(({ dividend, divisor, expected, description }) => {
      // Create fresh BigInteger instances for each case
      const a = new node_forge.jsbn.BigInteger(dividend);
      const b = new node_forge.jsbn.BigInteger(divisor);

      // Perform the division
      const q = a.divide(b);

      // Verify the quotient matches the expected value
      assert.strictEqual(
        q.toString(),
        expected,
        `Quotient mismatch – ${description}`
      );

      // Ensure the original dividend was not mutated by divide()
      assert.strictEqual(
        a.toString(),
        dividend,
        `Original dividend was altered – ${description}`
      );
    });
  });
});
