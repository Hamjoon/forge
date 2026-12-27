const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper – creates a BigInteger from a native Number.
 */
function fromNumber(num) {
  return new BigInteger(num);
}

/* -------------------------------------------------------------------------
 * Test data
 * ----------------------------------------------------------------------- */
const setBitCases = [
  {
    description:
      'Set the least‑significant bit of zero (mask longer than operand).',
    instance: 0,
    n: 0,
    expected: 1,
  },
  {
    description:
      'Set a bit (2⁵) that is higher than any existing bit but still within the same digit word.',
    instance: 8,
    n: 5,
    expected: 40,
  },
  {
    description:
      'Set a very high bit (2⁴⁰) on a small number – mask spans multiple internal digits.',
    instance: 3,
    n: 40,
    expected: 1099511627779,
  },
  {
    description: 'Set a bit that is already set (bit 2 of 0b101).',
    instance: 5,
    n: 2,
    expected: 5,
  },
  {
    description:
      'Set a cleared bit (bit 2) on a negative number – two’s‑complement handling.',
    instance: -5,
    n: 2,
    expected: -1,
  },
  {
    description: 'Set a bit on -1 (all bits are already 1).',
    instance: -1,
    n: 123,
    expected: -1,
  },
  {
    description: 'Set a high bit (2¹⁰) on zero.',
    instance: 0,
    n: 10,
    expected: 1024,
  },
  {
    description:
      'Set the next higher bit (2⁴) on 0b1111 – expands within the same word.',
    instance: 15,
    n: 4,
    expected: 31,
  },
  {
    description:
      'Attempt to set the least‑significant bit when it is already set (odd number).',
    instance: 123456789,
    n: 0,
    expected: 123456789,
  },
  {
    description: 'Set bit 0 on -2 (binary …1110) – becomes -1.',
    instance: -2,
    n: 0,
    expected: -1,
  },
  {
    description:
      'Set bit 2 (value 4) on -8 (…1000) – result should be -4.',
    instance: -8,
    n: 2,
    expected: -4,
  },
  {
    description:
      'Set a far‑outside bit (2³⁰) on a small positive number – multi‑digit expansion.',
    instance: 1,
    n: 30,
    expected: 1073741825,
  },
  {
    description:
      'Set bit 28 on the maximum value that fits in one digit (2²⁸‑1) – spans two digits.',
    instance: 268435455,
    n: 28,
    expected: 536870911,
  },
  {
    description:
      'Negative bit index is interpreted as a right‑shift mask that becomes zero; original value unchanged.',
    instance: 5,
    n: -1,
    expected: 5,
  },
  {
    description:
      'Negative bit index on zero produces a zero mask; result stays zero.',
    instance: 0,
    n: -5,
    expected: 0,
  },
  {
    description:
      'Set a very high bit on a negative number where all high bits are already 1 – unchanged.',
    instance: -12345,
    n: 50,
    expected: -12345,
  },
];

const setBitExceptionCases = [
  {
    description:
      'Calling setBit with undefined bit index should throw TypeError.',
    instance: 0,
    n: undefined,
    expectedError: TypeError,
  },
  {
    description:
      'Calling setBit with NaN as the bit index should raise TypeError.',
    instance: 0,
    n: NaN,
    expectedError: TypeError,
  },
  {
    description:
      'Calling setBit with Infinity as the bit index should raise TypeError.',
    instance: 0,
    n: Infinity,
    expectedError: TypeError,
  },
  {
    description:
      'Passing an object as the bit index forces a conversion to NaN and should throw TypeError.',
    instance: 0,
    n: {},
    expectedError: TypeError,
  },
  {
    description:
      "Invoking setBit on a null 'this' should throw TypeError.",
    instance: null,
    n: 5,
    expectedError: TypeError,
  },
];

/* -------------------------------------------------------------------------
 * Test suite
 * ----------------------------------------------------------------------- */
describe('jsbn.BigInteger.prototype.setBit', function () {
  // -----------------------------------------------------------------------
  // Simple hand‑crafted examples
  // -----------------------------------------------------------------------
  it('should set bit 0 on a zero value and return a new instance', function () {
    const original = fromNumber(0);
    const result = original.setBit(0);
    const expected = fromNumber(1);

    assert.strictEqual(result.compareTo(expected), 0);
    assert.strictEqual(original.compareTo(fromNumber(0)), 0);
    assert.notStrictEqual(result, original);
  });

  it('should set a higher-order bit on zero (e.g., bit 5) correctly', function () {
    const original = fromNumber(0);
    const result = original.setBit(5);
    const expected = fromNumber(32);

    assert.strictEqual(result.compareTo(expected), 0);
    assert.strictEqual(original.compareTo(fromNumber(0)), 0);
  });

  it('should leave the value unchanged when the bit is already set', function () {
    const original = fromNumber(5);
    const result = original.setBit(0); // bit 0 already set

    const expected = fromNumber(5);
    assert.strictEqual(result.compareTo(expected), 0);
    assert.strictEqual(original.compareTo(fromNumber(5)), 0);
  });

  it('should correctly set a previously unset bit (e.g., set bit 1 on 5)', function () {
    const original = fromNumber(5);
    const result = original.setBit(1);
    const expected = fromNumber(7);

    assert.strictEqual(result.compareTo(expected), 0);
    assert.strictEqual(original.compareTo(fromNumber(5)), 0);
  });

  it('should handle setting a bit far beyond the current length', function () {
    const original = fromNumber(0);
    const result = original.setBit(40);
    const expected = BigInteger.ONE.shiftLeft(40);

    assert.strictEqual(result.compareTo(expected), 0);
    assert.strictEqual(original.compareTo(fromNumber(0)), 0);
  });

  it('should be chainable – subsequent setBit calls work on the new instance', function () {
    const start = fromNumber(0);
    const afterFirst = start.setBit(2); // 4
    const afterSecond = afterFirst.setBit(5); // 4 + 32 = 36

    const expected = fromNumber(36);
    assert.strictEqual(afterSecond.compareTo(expected), 0);
    assert.strictEqual(afterFirst.compareTo(fromNumber(4)), 0);
    assert.strictEqual(start.compareTo(fromNumber(0)), 0);
  });

  // -----------------------------------------------------------------------
  // Data‑driven tests for the normal cases
  // -----------------------------------------------------------------------
  setBitCases.forEach(({ description, instance, n, expected }) => {
    it(description, function () {
      const original = fromNumber(instance);
      const result = original.setBit(n);
      const expectedBI = fromNumber(expected);

      assert.strictEqual(
        result.compareTo(expectedBI),
        0,
        `Result should equal ${expected}`
      );
      // original must stay unchanged (immutability)
      assert.strictEqual(
        original.compareTo(fromNumber(instance)),
        0,
        'Original instance must remain unchanged'
      );
      // a new object must be returned
      assert.notStrictEqual(result, original, 'setBit should return a new instance');
    });
  });

  // -----------------------------------------------------------------------
  // Data‑driven tests for exceptional cases
  // -----------------------------------------------------------------------
  setBitExceptionCases.forEach(
    ({ description, instance, n, expectedError }) => {
      it(description, function () {
        const call = () => {
          if (instance === null) {
            // invoke the method with a null this value
            node_forge.jsbn.BigInteger.prototype.setBit.call(null, n);
          } else {
            const original = fromNumber(instance);
            original.setBit(n);
          }
        };
        assert.throws(call, expectedError);
      });
    }
  );
});
