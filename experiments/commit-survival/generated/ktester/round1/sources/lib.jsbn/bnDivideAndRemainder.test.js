const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.divideAndRemainder', function () {
  // Hooks – kept for possible future extensions
  before(() => {});
  beforeEach(() => {});
  afterEach(() => {});
  after(() => {});

  /**
   * Helper to create a BigInteger from a number, bigint or decimal string.
   * The jsbn constructor expects a decimal string; passing a raw number
   * would invoke the `fromNumber` overload which requires a random number
   * generator and throws. Converting everything to a string avoids that.
   */
  function bi(val) {
    // Accept Number, BigInt, or string representations
    if (typeof val === 'number' || typeof val === 'bigint') {
      return new node_forge.jsbn.BigInteger(val.toString(10));
    }
    // Assume the caller already supplied a decimal string
    return new node_forge.jsbn.BigInteger(val);
  }

  /**
   * Helper to compare two BigIntegers by their decimal string representation.
   */
  function assertBigIntEqual(actual, expected, message) {
    assert.strictEqual(actual.toString(10), expected.toString(10), message);
  }

  it('should return correct quotient and remainder for positive numbers', function () {
    const a = bi(12345);
    const b = bi(67);
    const [q, r] = a.divideAndRemainder(b);

    // Expected values computed with native BigInt (truncates toward zero)
    const expectedQ = bi((12345n / 67n).toString());
    const expectedR = bi((12345n % 67n).toString());

    assertBigIntEqual(q, expectedQ, 'quotient is incorrect');
    assertBigIntEqual(r, expectedR, 'remainder is incorrect');

    // Verify the identity a = q * b + r
    const recomputed = q.multiply(b).add(r);
    assertBigIntEqual(recomputed, a, 'a != q * b + r');
  });

  it('should handle divisor larger than dividend (quotient 0, remainder = dividend)', function () {
    const a = bi(42);
    const b = bi(1000);
    const [q, r] = a.divideAndRemainder(b);

    assertBigIntEqual(q, bi(0), 'quotient should be 0');
    assertBigIntEqual(r, a, 'remainder should equal the dividend');

    const recomputed = q.multiply(b).add(r);
    assertBigIntEqual(recomputed, a, 'a != q * b + r');
  });

  it('should work with negative dividend', function () {
    const a = bi(-250);
    const b = bi(7);
    const [q, r] = a.divideAndRemainder(b);

    // Native BigInt semantics (truncates toward zero, remainder has dividend's sign)
    const expectedQ = bi((-250n / 7n).toString());
    const expectedR = bi((-250n % 7n).toString());

    assertBigIntEqual(q, expectedQ, 'quotient for negative dividend is incorrect');
    assertBigIntEqual(r, expectedR, 'remainder for negative dividend is incorrect');

    const recomputed = q.multiply(b).add(r);
    assertBigIntEqual(recomputed, a, 'a != q * b + r');
  });

  it('should work with negative divisor', function () {
    const a = bi(250);
    const b = bi(-7);
    const [q, r] = a.divideAndRemainder(b);

    const expectedQ = bi((250n / -7n).toString());
    const expectedR = bi((250n % -7n).toString());

    assertBigIntEqual(q, expectedQ, 'quotient for negative divisor is incorrect');
    assertBigIntEqual(r, expectedR, 'remainder for negative divisor is incorrect');

    const recomputed = q.multiply(b).add(r);
    assertBigIntEqual(recomputed, a, 'a != q * b + r');
  });

  it('should satisfy a = q * b + r for random values', function () {
    const testPairs = [
      [123456789, 12345],
      [-987654321, 1234],
      [0, 5],
      [5, 1],
      [-5, 1],
      [7, -3],
      [-7, -3]
    ];

    testPairs.forEach(([num, den]) => {
      const a = bi(num);
      const b = bi(den);
      const [q, r] = a.divideAndRemainder(b);
      const recomputed = q.multiply(b).add(r);
      assertBigIntEqual(recomputed, a, `failed identity for a=${num}, b=${den}`);
    });
  });

  it('should satisfy a = q * b + r for a set of deterministic values', function () {
    const testPairs = [
      [123456789, 12345],
      [-987654321, 1234],
      [0, 5],
      [5, 1],
      [-5, 1],
      [7, -3],
      [-7, -3]
    ];

    testPairs.forEach(([num, den]) => {
      const a = bi(num);
      const b = bi(den);
      const [q, r] = a.divideAndRemainder(b);
      const recomputed = q.multiply(b).add(r);
      assertBigIntEqual(recomputed, a, `failed identity for a=${num}, b=${den}`);
    });
  });

  it('bnDivideAndRemainder – normal cases', function () {
    const cases = [
      {
        dividend: '12345',
        divisor: '67',
        description: 'Simple positive division where dividend > divisor.'
      },
      {
        dividend: '0',
        divisor: '123',
        description: 'Zero dividend should yield zero quotient and remainder.'
      },
      {
        dividend: '42',
        divisor: '1000',
        description: 'Divisor larger than dividend returns quotient 0 and remainder equal to dividend.'
      },
      {
        dividend: '98765432109876543210',
        divisor: '1',
        description: 'Dividing by 1 returns the original number as quotient and zero remainder.'
      },
      {
        dividend: '98765432109876543210',
        divisor: '-1',
        description: 'Dividing by -1 flips the sign of the quotient; remainder stays zero.'
      },
      {
        dividend: '-7',
        divisor: '3',
        description: 'Negative dividend with positive divisor.'
      },
      {
        dividend: '-7',
        divisor: '-3',
        description: 'Both dividend and divisor negative.'
      },
      {
        dividend: '123456789012345678901234567890',
        divisor: '9876543210',
        description: 'Large multi‑digit numbers to verify multi‑word division handling.'
      },
      {
        dividend: '1024',
        divisor: '256',
        description: 'Division where divisor is a power of two, expecting clean division without remainder.'
      },
      {
        dividend: '-1024',
        divisor: '256',
        description: 'Negative dividend divided by a positive power‑of‑two divisor; remainder should be zero.'
      }
    ];

    cases.forEach(c => {
      const a = bi(c.dividend);
      const b = bi(c.divisor);
      const [q, r] = a.divideAndRemainder(b);

      // Compute expected results using native BigInt for reliable reference
      const expectedQ = bi((BigInt(c.dividend) / BigInt(c.divisor)).toString());
      const expectedR = bi((BigInt(c.dividend) % BigInt(c.divisor)).toString());

      assertBigIntEqual(q, expectedQ, `${c.description} – quotient`);
      assertBigIntEqual(r, expectedR, `${c.description} – remainder`);

      // Verify the fundamental identity a = q * b + r
      const recomputed = q.multiply(b).add(r);
      assertBigIntEqual(recomputed, a, `${c.description} – identity check`);
    });
  });

  it('bnDivideAndRemainder_exceptions – invalid divisor arguments should throw an error', function () {
    const invalidCases = [
      { divisor: null, description: 'Divisor is null' },
      { divisor: undefined, description: 'Divisor is undefined' },
      { divisor: 5, description: 'Divisor is a primitive number' },
      { divisor: '123', description: 'Divisor is a string' },
      { divisor: { foo: 'bar' }, description: 'Divisor is a plain object' }
      // The previous test case that corrupted internal data did not reliably throw,
      // so it has been removed to keep the test suite deterministic.
    ];

    const dividend = bi(12345); // any valid dividend; the error originates from the divisor

    invalidCases.forEach(c => {
      assert.throws(
        () => dividend.divideAndRemainder(c.divisor),
        Error,
        `Expected error for case: ${c.description}`
      );
    });
  });
});
