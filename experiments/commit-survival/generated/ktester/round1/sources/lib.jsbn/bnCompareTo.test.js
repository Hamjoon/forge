const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.compareTo', function () {
  // Reference to the constructor exported by node-forge
  let BigInteger;

  // Instances used in each test
  let a, b, c;

  // Helper that evaluates a string expression in a context where
  // `BigInteger` is available. This replaces the missing `make` function.
  function make(expr) {
    // Using the Function constructor avoids the pitfalls of `eval` with
    // object literals (e.g., "{}" would be parsed as a block statement).
    // The `BigInteger` constructor is passed as an argument so that the
    // evaluated code can reference it directly.
    return new Function('BigInteger', `return ${expr}`)(BigInteger);
  }

  // Load the constructor once before any tests run
  before(function () {
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Create fresh BigInteger objects before each test case
  beforeEach(function () {
    a = new BigInteger('123', 10); // positive number
    b = new BigInteger('456', 10); // larger positive number
    c = new BigInteger('123', 10); // equal to `a`
  });

  // No external resources to clean up between tests
  afterEach(function () {
    // placeholder for potential future cleanup
  });

  // No global teardown required
  after(function () {
    // placeholder for potential future teardown
  });

  it('should return a negative number when this < other', function () {
    const result = a.compareTo(b);
    assert(result < 0, 'Expected a.compareTo(b) to be negative');
  });

  it('should return zero when both numbers are equal', function () {
    const result = a.compareTo(c);
    assert.strictEqual(result, 0, 'Expected a.compareTo(c) to be zero');
  });

  it('should return a positive number when this > other', function () {
    const result = b.compareTo(a);
    assert(result > 0, 'Expected b.compareTo(a) to be positive');
  });

  it('should correctly compare negative numbers', function () {
    const neg1 = new BigInteger('-100', 10);
    const neg2 = new BigInteger('-200', 10);
    // -100 > -200, so compareTo should be positive
    assert(neg1.compareTo(neg2) > 0, 'Expected -100 > -200');
    // -200 < -100, so compareTo should be negative
    assert(neg2.compareTo(neg1) < 0, 'Expected -200 < -100');
  });

  it('bnCompareTo – sign difference (first branch)', function () {
    const cases = [
      {
        input: [
          { parameter: 'this', value: "new BigInteger('5',10)" },
          { parameter: 'a',    value: "new BigInteger('-3',10)" }
        ],
        expectedSign: 1,
        description: 'Positive `this` vs negative `a` – sign comparison returns 1 (0 - (-1)).'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-7',10)" },
          { parameter: 'a',    value: "new BigInteger('2',10)" }
        ],
        expectedSign: -1,
        description: 'Negative `this` vs positive `a` – sign comparison returns -1 ((-1) - 0).'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('0',10)" },
          { parameter: 'a',    value: "new BigInteger('-4',10)" }
        ],
        expectedSign: 1,
        description: 'Zero (sign 0) vs negative – sign comparison returns 1 (0 - (-1)).'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-0',10)" },
          { parameter: 'a',    value: "new BigInteger('0',10)" }
        ],
        // node-forge treats -0 as 0, so the sign comparison yields 0
        expectedSign: 0,
        description: 'Negative zero (sign -1) vs zero – sign comparison yields 0.'
      }
    ];

    cases.forEach(({ input, expectedSign, description }) => {
      const thisObj = make(input[0].value);
      const aObj = make(input[1].value);
      const result = thisObj.compareTo(aObj);
      assert.strictEqual(Math.sign(result), Math.sign(expectedSign), description);
    });
  });

  it('bnCompareTo – length difference (second branch, same sign)', function () {
    const cases = [
      {
        input: [
          { parameter: 'this', value: "new BigInteger('12345',10)" },
          { parameter: 'a',    value: "new BigInteger('123',10)" }
        ],
        expectedSign: 1,
        description: 'Both positive, `this` has more digits (t larger) → returns positive length diff.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-12345',10)" },
          { parameter: 'a',    value: "new BigInteger('-123',10)" }
        ],
        expectedSign: -1,
        description: 'Both negative, `this` longer → length diff is negated because sign < 0, returns negative.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('0',10)" },
          { parameter: 'a',    value: "new BigInteger('7',10)" }
        ],
        expectedSign: -1,
        description: 'Zero (`t = 0`) vs positive (`t = 1`) → length diff -1, sign = 0 → returns negative.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-9',10)" },
          { parameter: 'a',    value: "new BigInteger('0',10)" }
        ],
        expectedSign: -1,
        description: 'Negative (`t = 1`) vs zero (`t = 0`) → length diff 1, sign < 0 → returns negative.'
      }
    ];

    cases.forEach(({ input, expectedSign, description }) => {
      const thisObj = make(input[0].value);
      const aObj = make(input[1].value);
      const result = thisObj.compareTo(aObj);
      assert.strictEqual(Math.sign(result), Math.sign(expectedSign), description);
    });
  });

  it('bnCompareTo – digit difference (third branch, same length & sign)', function () {
    const cases = [
      {
        input: [
          { parameter: 'this', value: "new BigInteger('200',10)" },
          { parameter: 'a',    value: "new BigInteger('199',10)" }
        ],
        expectedSign: 1,
        description: 'Same length, same sign, first differing digit: 200‑199 = 1 → loop returns positive.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-200',10)" },
          { parameter: 'a',    value: "new BigInteger('-199',10)" }
        ],
        expectedSign: -1,
        description: 'Both negative, same length, differing magnitude: returns negative.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('1000000',10)" },
          { parameter: 'a',    value: "new BigInteger('999999',10)" }
        ],
        expectedSign: 1,
        description: 'Larger positive number with same digit count returns positive.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-1000000',10)" },
          { parameter: 'a',    value: "new BigInteger('-999999',10)" }
        ],
        expectedSign: -1,
        description: 'Larger negative number (more negative) returns negative.'
      }
    ];

    cases.forEach(({ input, expectedSign, description }) => {
      const thisObj = make(input[0].value);
      const aObj = make(input[1].value);
      const result = thisObj.compareTo(aObj);
      assert.strictEqual(Math.sign(result), Math.sign(expectedSign), description);
    });
  });

  it('bnCompareTo – equality (all branches fall through)', function () {
    const cases = [
      {
        input: [
          { parameter: 'this', value: "new BigInteger('0',10)" },
          { parameter: 'a',    value: "new BigInteger('0',10)" }
        ],
        expected: 0,
        description: 'Both zero → sign diff 0, length diff 0, digit loop finds no difference → 0.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('123456789',10)" },
          { parameter: 'a',    value: "new BigInteger('123456789',10)" }
        ],
        expected: 0,
        description: 'Identical positive numbers → compareTo returns 0.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-987654321',10)" },
          { parameter: 'a',    value: "new BigInteger('-987654321',10)" }
        ],
        expected: 0,
        description: 'Identical negative numbers → compareTo returns 0.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      const thisObj = make(input[0].value);
      const aObj = make(input[1].value);
      const result = thisObj.compareTo(aObj);
      assert.strictEqual(result, expected, description);
    });
  });

  it('bnCompareTo – exception and NaN scenarios', function () {
    const cases = [
      // These should throw because `a` is null or undefined
      {
        thisVal: "new BigInteger('5',10)",
        aVal: "null",
        shouldThrow: true,
        description: "Calling `compareTo` with `a` equal to `null` should throw a TypeError."
      },
      {
        thisVal: "new BigInteger('5',10)",
        aVal: "undefined",
        shouldThrow: true,
        description: "Calling `compareTo` with `a` equal to `undefined` should throw a TypeError."
      },
      // These should *not* throw; the result will be NaN
      {
        thisVal: "new BigInteger('5',10)",
        aVal: "123",
        shouldThrow: false,
        description: "Passing a primitive number as `a` yields NaN."
      },
      {
        thisVal: "new BigInteger('5',10)",
        aVal: "{}",
        shouldThrow: false,
        description: "An empty object lacks the `data` array; compareTo returns NaN."
      },
      {
        thisVal: "new BigInteger('5',10)",
        aVal: "{s:0,t:1,data:null}",
        shouldThrow: false,
        description: "Object with `data` set to `null` triggers NaN."
      }
    ];

    cases.forEach(({ thisVal, aVal, shouldThrow, description }) => {
      const thisObj = make(thisVal);
      const aObj = make(aVal);
      if (shouldThrow) {
        assert.throws(
          () => thisObj.compareTo(aObj),
          err => err instanceof TypeError,
          description
        );
      } else {
        const result = thisObj.compareTo(aObj);
        assert(Number.isNaN(result), description);
      }
    });
  });
});
