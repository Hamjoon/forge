const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper that creates a BigInteger instance from the supplied value.
 * - `null`   → null (used to test error handling)
 * - number   → returned as‑is so that the method under test throws a TypeError
 * - string   → interpreted as a decimal literal and converted to a BigInteger
 */
function buildBigInt(val) {
  if (val === null) return null;
  if (typeof val === 'number') return val; // keep primitive for error tests
  return new BigInteger(val); // string → BigInteger
}

/* -------------------------------------------------------------------------- */
/*  Normal (successful) test cases                                           */
/* -------------------------------------------------------------------------- */
const normalCases = [
  {
    description: 'Simple addition of two positive numbers without carry; 123 + 456 = 579.',
    this: '123',
    a: '456',
    r: '0',
    expected: '579'
  },
  {
    description: 'Addition that triggers a carry into a new most‑significant digit (DV‑1 + 1).',
    this: '268435455', // 2^28‑1, the maximal single digit for DB=28
    a: '1',
    r: '0',
    expected: '268435456'
  },
  {
    description: 'Adding a positive and a negative number where the positive operand is larger; 5 + (‑3) = 2.',
    this: '5',
    a: '-3',
    r: '0',
    expected: '2'
  },
  {
    description: 'Adding a positive and a negative number where the negative operand dominates; 5 + (‑8) = -3.',
    this: '5',
    a: '-8',
    r: '0',
    expected: '-3'
  },
  {
    description: 'Addition of two negative numbers; (‑5) + (‑7) = -12.',
    this: '-5',
    a: '-7',
    r: '0',
    expected: '-12'
  },
  {
    description: 'Addition where the first operand spans two internal digits (DV + 5) and a small second operand.',
    this: '268435461',
    a: '10',
    r: '0',
    expected: '268435471'
  },
  {
    description: 'Adding two zero values; edge case should yield zero.',
    this: '0',
    a: '0',
    r: '0',
    expected: '0'
  }
];

/* -------------------------------------------------------------------------- */
/*  Exception (error‑handling) test cases                                    */
/* -------------------------------------------------------------------------- */
const exceptionCases = [
  {
    description: 'Calling addTo with a null `this` reference should raise a TypeError.',
    this: null,
    a: '123',
    r: '0',
    // Node 14+ wording: “Cannot read properties of null (reading 'data')”
    expectedMessage: /Cannot read.*data.*null/
  },
  {
    description: 'Passing `null` as the addend `a` should raise a TypeError.',
    this: '123',
    a: null,
    r: '0',
    expectedMessage: /Cannot read.*t.*null/
  },
  {
    description: 'Providing `null` for the result container `r` should raise a TypeError.',
    this: '123',
    a: '456',
    r: null,
    expectedMessage: /Cannot set.*data.*null/
  },
  {
    description: 'Supplying a primitive number instead of a `BigInteger` for `a` should cause a TypeError.',
    this: '123',
    a: 456, // primitive number, not a BigInteger
    r: '0',
    expectedMessage: /Cannot read.*t.*(undefined|null)/
  },
  {
    description: 'Passing an object without the `clamp` method as `r` will cause a TypeError.',
    this: '123',
    a: '456',
    r: {}, // plain object, lacks clamp()
    expectedMessage: /r\.clamp is not a function/
  }
];

describe('jsbn.BigInteger.prototype.addTo', function () {
  // Instances that will be (re)created before each test
  let a, b, r;

  beforeEach(function () {
    a = b = r = null;
  });

  /* ---------------------------------------------------------------------- */
  /*  Positive / normal usage tests                                          */
  /* ---------------------------------------------------------------------- */
  it('adds two positive numbers correctly', function () {
    // 123 + 456 = 579
    b = new BigInteger('456');
    a = new BigInteger('123');
    r = new BigInteger(null); // mutable result container
    b.addTo(a, r);
    assert.strictEqual(r.toString(10), '579');
  });

  it('handles carry across digit boundaries', function () {
    // 2^28 - 1 = 268435455, add 1 → 268435456
    const maxDigit = (1 << 28) - 1; // 268435455
    b = new BigInteger(String(maxDigit));
    a = new BigInteger('1');
    r = new BigInteger(null);
    b.addTo(a, r);
    assert.strictEqual(r.toString(10), String(maxDigit + 1));
  });

  it('adds a positive and a negative number resulting in a positive', function () {
    // 5 + (-3) = 2
    b = new BigInteger('5');
    a = new BigInteger('-3');
    r = new BigInteger(null);
    b.addTo(a, r);
    assert.strictEqual(r.toString(10), '2');
  });

  it('adds a positive and a negative number resulting in a negative', function () {
    // (-10) + 3 = -7
    b = new BigInteger('-10');
    a = new BigInteger('3');
    r = new BigInteger(null);
    b.addTo(a, r);
    assert.strictEqual(r.toString(10), '-7');
  });

  it('adds two large numbers represented as decimal strings', function () {
    const s1 = '123456789012345678901234567890';
    const s2 = '987654321098765432109876543210';
    const expected = '1111111110111111111011111111100';
    b = new BigInteger(s1, 10);
    a = new BigInteger(s2, 10);
    r = new BigInteger(null);
    b.addTo(a, r);
    assert.strictEqual(r.toString(10), expected);
  });

  it('adds zero correctly', function () {
    b = new BigInteger('0');
    a = new BigInteger('12345');
    r = new BigInteger(null);
    b.addTo(a, r);
    assert.strictEqual(r.toString(10), '12345');
  });

  it('performs correct addition for a variety of inputs', function () {
    normalCases.forEach(tc => {
      b = buildBigInt(tc.this);
      a = buildBigInt(tc.a);
      r = buildBigInt(tc.r);
      b.addTo(a, r);
      assert.strictEqual(r.toString(10), tc.expected, `Failed case: ${tc.description}`);
    });
  });

  /* ---------------------------------------------------------------------- */
  /*  Error handling tests                                                   */
  /* ---------------------------------------------------------------------- */
  it('throws TypeError with appropriate messages for invalid arguments', function () {
    exceptionCases.forEach(tc => {
      b = buildBigInt(tc.this);
      a = buildBigInt(tc.a);
      r = buildBigInt(tc.r);

      const call = () => {
        if (b === null) {
          // Directly invoke the prototype method with a null `this`.
          BigInteger.prototype.addTo.call(b, a, r);
        } else {
          b.addTo(a, r);
        }
      };

      assert.throws(
        call,
        err => err instanceof TypeError && tc.expectedMessage.test(err.message),
        `Expected TypeError for case: ${tc.description}`
      );
    });
  });
});
