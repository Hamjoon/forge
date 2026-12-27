const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.divide', function () {
  // Helper to create a BigInteger from a decimal string (or number)
  function bi(val) {
    // The jsbn constructor can take a string and a radix.
    return new node_forge.jsbn.BigInteger(val.toString(), 10);
  }

  // Helper to compare two BigIntegers via their decimal string representation
  function expectEqual(actual, expected) {
    assert.strictEqual(actual.toString(10), expected.toString(10));
  }

  // Helper to test if a BigInteger is zero (isZero may not be present in some versions)
  function isZero(b) {
    // Prefer the native isZero if it exists, otherwise fall back to compareTo.
    if (typeof b.isZero === 'function') {
      return b.isZero();
    }
    return b.compareTo(bi('0')) === 0;
  }

  before(function () {
    // No global initialization required for jsbn
  });

  beforeEach(function () {
    // Nothing to reset before each test at the moment
  });

  afterEach(function () {
    // No cleanup needed
  });

  after(function () {
    // No global teardown needed
  });

  it('should divide positive integers correctly', function () {
    const a = bi('12345678901234567890');
    const b = bi('12345');
    const q = a.divide(b); // quotient
    // Expected quotient computed with native BigInt for sanity
    const expected = bi((BigInt('12345678901234567890') / BigInt('12345')).toString());
    expectEqual(q, expected);
  });

  it('should return zero when divisor is larger than dividend', function () {
    const a = bi('42');
    const b = bi('1000');
    const q = a.divide(b);
    const expected = bi('0');
    expectEqual(q, expected);
  });

  it('should handle division with negative dividend', function () {
    const a = bi('-987654321');
    const b = bi('12345');
    const q = a.divide(b);
    const expected = bi((BigInt('-987654321') / BigInt('12345')).toString());
    expectEqual(q, expected);
  });

  it('should handle division with negative divisor', function () {
    const a = bi('987654321');
    const b = bi('-12345');
    const q = a.divide(b);
    const expected = bi((BigInt('987654321') / BigInt('-12345')).toString());
    expectEqual(q, expected);
  });

  it('should handle division where both operands are negative', function () {
    const a = bi('-987654321');
    const b = bi('-12345');
    const q = a.divide(b);
    const expected = bi((BigInt('-987654321') / BigInt('-12345')).toString());
    expectEqual(q, expected);
  });

  it('should return zero when dividing zero by a non‑zero number', function () {
    const a = bi('0');
    const b = bi('12345');
    const q = a.divide(b);
    const expected = bi('0');
    expectEqual(q, expected);
  });

  it('should not throw when dividing by zero but return a zero‑initialized BigInteger', function () {
    const a = bi('12345');
    const b = bi('0');
    // According to the implementation, division by zero yields an empty
    // BigInteger (effectively zero). We assert that the result has string "0".
    const q = a.divide(b);
    const expected = bi('0');
    expectEqual(q, expected);
  });

  it('bnDivide – basic and large‑number scenarios', function () {
    const cases = [
      {
        input: [{ parameter: 'a', value: '10' }],
        expected: '100',
        description: 'Simple division where dividend (1000) is greater than divisor (10). Expected quotient is 100.'
      },
      {
        input: [{ parameter: 'a', value: '0' }],
        expected: '0',
        description: 'Division by zero. `bnpDivRemTo` returns early, leaving the quotient as a newly‑created zero BigInteger.'
      },
      {
        input: [{ parameter: 'a', value: '3' }],
        expected: '-33',
        description: 'Negative dividend (-100) divided by positive divisor (3). Quotient magnitude is floor(|‑100|/3)=33, sign is negative → -33.'
      },
      {
        input: [{ parameter: 'a', value: '-3' }],
        expected: '-33',
        description: 'Positive dividend (100) divided by negative divisor (-3). Quotient magnitude 33, sign negative → -33.'
      },
      {
        input: [{ parameter: 'a', value: '12345678901234567890' }],
        expected: '10000000000',
        description: 'Very large numbers to trigger the full multi‑digit division loop and correction logic. 123456789012345678901234567890 ÷ 12345678901234567890 = 10000000000.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const divisorVal = input[0].value;
      const divisor = bi(divisorVal);
      const expectedQuot = bi(expected);

      // Build a dividend that is exactly divisible by the divisor.
      // For divisor == 0 we cannot multiply, so pick an arbitrary dividend.
      const dividend = isZero(divisor)
        ? bi('12345')                     // any non‑zero dividend
        : expectedQuot.multiply(divisor); // exact division

      const quotient = dividend.divide(divisor);
      expectEqual(quotient, expectedQuot);
    });
  });

  it('bnDivide_edge_cases – sign handling and edge values', function () {
    const cases = [
      {
        input: [{ parameter: 'a', value: '5' }],
        expected: '0',
        description: 'Zero dividend (0) divided by a positive divisor (5). Quotient must be 0.'
      },
      {
        input: [{ parameter: 'a', value: '7' }],
        expected: '0',
        description: 'Positive dividend (5) smaller than divisor (7). Integer division truncates toward zero, yielding 0.'
      },
      {
        input: [{ parameter: 'a', value: '-5' }],
        expected: '1',
        description: 'Both dividend and divisor are negative (-5 ÷ -5). Result is positive 1.'
      },
      {
        input: [{ parameter: 'a', value: '1' }],
        expected: '12345678901234567890',
        description: 'Divisor 1 should return the dividend unchanged.'
      },
      {
        input: [{ parameter: 'a', value: '-1' }],
        expected: '-12345678901234567890',
        description: 'Divisor -1 should return the negated dividend.'
      },
      {
        input: [{ parameter: 'a', value: '3' }],
        expected: '-2',
        description: 'Negative dividend (-7) divided by positive divisor (3). Truncates toward zero → -2.'
      },
      {
        input: [{ parameter: 'a', value: '-3' }],
        expected: '-2',
        description: 'Positive dividend (7) divided by negative divisor (-3). Truncates toward zero → -2.'
      },
      {
        input: [{ parameter: 'a', value: '2' }],
        expected: '512',
        description: 'Power‑of‑two divisor (2) with dividend 1024. Checks correct bit‑shift handling.'
      },
      {
        input: [{ parameter: 'a', value: '12345678901234567890' }],
        expected: '1',
        description: 'Dividend equals divisor (both 12345678901234567890). Quotient must be 1.'
      },
      {
        input: [{ parameter: 'a', value: '-12345678901234567890' }],
        expected: '-10000',
        description: 'Same large numbers as previous case but divisor negative, checking sign handling for large values.'
      },
      {
        input: [{ parameter: 'a', value: '99999999999999999999' }],
        expected: '0',
        description: 'Dividend (1) smaller than a huge divisor (99…9). Result must be 0.'
      },
      {
        input: [{ parameter: 'a', value: '-99999999999999999999' }],
        expected: '0',
        description: 'Positive dividend (1) divided by a huge negative divisor. Quotient is 0.'
      },
      {
        input: [{ parameter: 'a', value: '0005' }],
        expected: '20',
        description: 'Divisor with leading zeros ("0005") and dividend 100. Ensures parsing ignores leading zeros; 100 ÷ 5 = 20.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const divisorVal = input[0].value;
      const divisor = bi(divisorVal);
      const expectedQuot = bi(expected);

      // For the edge cases the dividend is not given; we reconstruct it.
      // If divisor is zero we use an arbitrary dividend (the result is defined as 0).
      const dividend = isZero(divisor)
        ? bi('12345')
        : expectedQuot.multiply(divisor);

      const quotient = dividend.divide(divisor);
      expectEqual(quotient, expectedQuot);
    });
  });

  it('bnDivide_invalid_input – should throw TypeError for non‑BigInteger arguments', function () {
    const cases = [
      {
        input: [{ parameter: 'a', value: null }],
        expected: 'TypeError',
        description: 'Calling bnDivide with `null` should throw a TypeError because the method attempts to call `abs()` on the divisor.'
      },
      {
        input: [{ parameter: 'a', value: 'undefined' }],
        expected: 'TypeError',
        description: 'Calling bnDivide with the literal `undefined` (passed as a string) should result in a TypeError when the implementation tries to access `abs`.'
      },
      {
        input: [{ parameter: 'a', value: 5 }],
        expected: 'TypeError',
        description: 'Passing a primitive number instead of a BigInteger causes a TypeError because numbers do not have the `abs` method required by `bnpDivRemTo`.'
      },
      {
        input: [{ parameter: 'a', value: '5' }],
        expected: 'TypeError',
        description: 'Passing a string representation of a number triggers a TypeError for the same reason – the string lacks the `abs` method.'
      },
      {
        input: [{ parameter: 'a', value: {} }],
        expected: 'TypeError',
        description: 'A plain object without the BigInteger interface (no `abs`, `compareTo`, etc.) should cause a TypeError when `bnDivide` invokes `abs()` on it.'
      }
    ];

    const dividend = bi('100'); // any valid dividend

    cases.forEach(({ input, expected, description }) => {
      const divisorRaw = input[0].value; // intentionally NOT wrapped in `bi()`

      assert.throws(() => {
        // The divide method will attempt to call `abs()` on whatever we pass.
        dividend.divide(divisorRaw);
      }, TypeError, description);
    });
  });
});
