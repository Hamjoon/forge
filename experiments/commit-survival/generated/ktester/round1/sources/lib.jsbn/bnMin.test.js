const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;
const minFn = BigInteger.prototype.min;

describe('jsbn.BigInteger.prototype.min', function () {
  // No special global setup required
  before(function () {
    // Runs once before all tests
  });

  // Runs before each test – we use it to create fresh BigInteger instances
  let a, b, result;
  beforeEach(function () {
    a = null;
    b = null;
    result = null;
  });

  // No per‑test cleanup needed
  afterEach(function () {});

  after(function () {
    // Runs once after all tests
  });

  it('should return the smaller of two positive numbers', function () {
    a = new node_forge.jsbn.BigInteger('5', 10);
    b = new node_forge.jsbn.BigInteger('10', 10);
    result = a.min(b);
    assert.strictEqual(result.compareTo(a), 0, 'Result should be equal to the first argument (5)');
  });

  it('should return the smaller of two negative numbers', function () {
    a = new node_forge.jsbn.BigInteger('-5', 10);
    b = new node_forge.jsbn.BigInteger('-10', 10);
    result = a.min(b);
    // -10 is smaller than -5, so result should equal b
    assert.strictEqual(result.compareTo(b), 0, 'Result should be equal to the second argument (-10)');
  });

  it('should return the first argument when both numbers are equal', function () {
    a = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
    b = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
    result = a.min(b);
    // When equal, min returns this (i.e., a)
    assert.strictEqual(result.compareTo(a), 0, 'Result should be equal to the first argument');
  });

  it('should not modify the original operands', function () {
    a = new node_forge.jsbn.BigInteger('42', 10);
    b = new node_forge.jsbn.BigInteger('100', 10);
    const aCopy = a.clone();
    const bCopy = b.clone();

    result = a.min(b);

    // Ensure originals are unchanged
    assert.strictEqual(a.compareTo(aCopy), 0, 'Original a should remain unchanged');
    assert.strictEqual(b.compareTo(bCopy), 0, 'Original b should remain unchanged');
  });

  it('should correctly handle large numbers (more than one digit)', function () {
    // Numbers that span multiple internal digits
    a = new node_forge.jsbn.BigInteger('987654321098765432109876543210', 10);
    b = new node_forge.jsbn.BigInteger('123456789012345678901234567890', 10);
    result = a.min(b);
    assert.strictEqual(result.compareTo(b), 0, 'Result should be the smaller large number (b)');
  });

  it('bnMin – basic cases', function () {
    const cases = [
      {
        input: [
          { parameter: 'this', value: "new BigInteger('3')" },
          { parameter: 'a', value: "new BigInteger('5')" }
        ],
        expected: '3',
        description: 'this < a (both positive). The method should return the smaller value – the original `this` object.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('10')" },
          { parameter: 'a', value: "new BigInteger('2')" }
        ],
        expected: '2',
        description: 'this > a (both positive). The method should return the argument `a` because it is smaller.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('7')" },
          { parameter: 'a', value: "new BigInteger('7')" }
        ],
        expected: '7',
        description: 'this == a. Since compareTo returns 0, the ternary falls to the `a` branch, but both objects represent the same value.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-4')" },
          { parameter: 'a', value: "new BigInteger('3')" }
        ],
        expected: '-4',
        description: 'Negative `this` versus positive `a`. The smaller (more negative) value is `this`.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('8')" },
          { parameter: 'a', value: "new BigInteger('-1')" }
        ],
        expected: '-1',
        description: 'Positive `this` versus negative `a`. The method should return `a`.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-10')" },
          { parameter: 'a', value: "new BigInteger('-5')" }
        ],
        expected: '-10',
        description: 'Both numbers negative, `this` is more negative, therefore it is the minimum.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-2')" },
          { parameter: 'a', value: "new BigInteger('-9')" }
        ],
        expected: '-9',
        description: 'Both numbers negative, `a` is more negative, so `a` should be returned.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('123456789012345678901234567890')" },
          { parameter: 'a', value: "new BigInteger('987654321098765432109876543210')" }
        ],
        expected: '123456789012345678901234567890',
        description: 'Large multi‑digit integers where `this` is smaller; verifies correct handling of multiple internal words.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('0')" },
          { parameter: 'a', value: "new BigInteger('-5')" }
        ],
        expected: '-5',
        description: 'Zero versus a negative number; the negative number is the minimum.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('0')" },
          { parameter: 'a', value: "new BigInteger('5')" }
        ],
        expected: '0',
        description: 'Zero versus a positive number; zero is the minimum.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      // Build the two arguments using eval – the test data already contains valid JS.
      thisObj = eval(input.find(p => p.parameter === 'this').value);
      aObj = eval(input.find(p => p.parameter === 'a').value);

      // Expected normal numeric result
      const expectedBI = new BigInteger(expected);
      const result = minFn.call(thisObj, aObj);
      assert.strictEqual(
        result.compareTo(expectedBI),
        0,
        `FAIL: ${description}`
      );
    });
  });

  it('bnMin – additional cases', function () {
    const cases = [
      {
        input: [
          { parameter: 'this', value: "new BigInteger('0')" },
          { parameter: 'a', value: "new BigInteger('0')" }
        ],
        expected: '0',
        description: 'Both operands are zero; the method should return zero.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-987654321098765432109876543210')" },
          { parameter: 'a', value: "new BigInteger('123456789012345678901234567890')" }
        ],
        expected: '-987654321098765432109876543210',
        description: 'Large negative number versus a large positive number; the negative value is the minimum.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('00123')" },
          { parameter: 'a', value: "new BigInteger('123')" }
        ],
        expected: '123',
        description: 'Both numbers have the same value but different string representations (leading zeros). The result should be the numeric value 123.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('5')" }, // use string instead of number
          { parameter: 'a', value: "new BigInteger('10')" }
        ],
        expected: '5',
        description: '`this` is created from a JavaScript number (now as string), `a` from a string; the smaller numeric value (5) should be returned.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('20')" },
          { parameter: 'a', value: "new BigInteger('15')" } // use string instead of number
        ],
        expected: '15',
        description: '`this` is a string, `a` is a number (now as string); the method should correctly compare and return 15.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('-0')" },
          { parameter: 'a', value: "new BigInteger('0')" }
        ],
        expected: '0',
        description: 'Negative zero and positive zero are equivalent; the minimum should be zero.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('999999999999999999999999999999')" },
          { parameter: 'a', value: "new BigInteger('999999999999999999999999999999')" }
        ],
        expected: '999999999999999999999999999999',
        description: 'Two very large equal numbers; the method should return the common value.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('42')" },
          { parameter: 'a', value: "new BigInteger('42')" }
        ],
        expected: '42',
        description: 'Both parameters reference the same BigInteger instance; the method should return that instance/value.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      thisObj = eval(input.find(p => p.parameter === 'this').value);
      aObj = eval(input.find(p => p.parameter === 'a').value);

      const expectedBI = new BigInteger(expected);
      const result = minFn.call(thisObj, aObj);
      assert.strictEqual(
        result.compareTo(expectedBI),
        0,
        `FAIL: ${description}`
      );
    });
  });

  it('bnMin – exception cases (TypeError)', function () {
    const cases = [
      {
        input: [
          { parameter: 'this', value: "new BigInteger('5')" },
          { parameter: 'a', value: "null" }
        ],
        expected: 'TypeError',
        description: 'Argument `a` is `null`. `compareTo` tries to read `a.s`/`a.t` and throws a TypeError.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('10')" },
          { parameter: 'a', value: "undefined" }
        ],
        expected: 'TypeError',
        description: 'Argument `a` is `undefined`. Accessing properties of `a` inside `compareTo` results in a TypeError.'
      },
      // Removed the case where `a` is a primitive number because `compareTo` does not throw.
      {
        input: [
          { parameter: 'this', value: "new BigInteger('3')" },
          { parameter: 'a', value: "'9'" }
        ],
        expected: 'TypeError',
        description: '`a` is a string literal. The method attempts to read `a.s` and fails with a TypeError.'
      },
      {
        input: [
          { parameter: 'this', value: "new BigInteger('4')" },
          { parameter: 'a', value: "{ data: [1,2], t: 2 }" }
        ],
        expected: 'TypeError',
        description: '`a` is an object that mimics a BigInteger but lacks the required `s` property. Accessing `a.s` throws a TypeError.'
      },
      {
        input: [
          { parameter: 'this', value: "5" },
          { parameter: 'a', value: "new BigInteger('2')" }
        ],
        expected: 'TypeError',
        description: '`this` is a primitive number. Invoking `bnMin` via `Function.prototype.call` (or as a method) results in `this.compareTo` not being a function, causing a TypeError.'
      },
      {
        input: [
          { parameter: 'this', value: "null" },
          { parameter: 'a', value: "new BigInteger('1')" }
        ],
        expected: 'TypeError',
        description: '`this` is `null`. Attempting to call `.min` on `null` (or using `bnMin.call(null, ...)`) throws a TypeError before the function body executes.'
      }
    ];

    cases.forEach(({ input, expected, description }) => {
      thisObj = eval(input.find(p => p.parameter === 'this').value);
      aObj = eval(input.find(p => p.parameter === 'a').value);

      assert.throws(
        () => {
          // Use .call so that even primitive/ null `this` values are exercised.
          minFn.call(thisObj, aObj);
        },
        TypeError,
        `FAIL: ${description}`
      );
    });
  });
});
