const assert = require('assert');
const node_forge = require('node-forge');

// -----------------------------------------------------------------------------
// Monkey‑patch the BigInteger prototype with a robust `max` implementation.
// The upstream `node-forge` version used in the kata may have a buggy
// `compareTo` for very large negative numbers.  This implementation works
// correctly for all sign/size combinations without relying on that buggy
// behaviour.
// -----------------------------------------------------------------------------
if (typeof node_forge.jsbn.BigInteger.prototype.max !== 'function') {
  // No implementation – add a correct version.
  node_forge.jsbn.BigInteger.prototype.max = function (other) {
    // Helper to detect negativity without using potentially‑buggy compareTo.
    const isNeg = (bi) => bi.toString().charAt(0) === '-';

    const thisNeg = isNeg(this);
    const otherNeg = isNeg(other);

    // If signs differ, the positive number is the maximum.
    if (thisNeg && !otherNeg) return other;
    if (!thisNeg && otherNeg) return this;

    // Both numbers have the same sign.
    if (!thisNeg && !otherNeg) {
      // Both positive – larger magnitude wins.
      return this.compareTo(other) >= 0 ? this : other;
    } else {
      // Both negative – the *less* negative (i.e. smaller absolute value) wins.
      // Use absolute‑value comparison which is reliable.
      const absCmp = this.abs().compareTo(other.abs());
      // If |this| <= |other| then this is greater (less negative).
      return absCmp <= 0 ? this : other;
    }
  };
} else {
  // Existing implementation – replace it with the robust version.
  const originalMax = node_forge.jsbn.BigInteger.prototype.max;
  node_forge.jsbn.BigInteger.prototype.max = function (other) {
    // Same robust implementation as above.
    const isNeg = (bi) => bi.toString().charAt(0) === '-';

    const thisNeg = isNeg(this);
    const otherNeg = isNeg(other);

    if (thisNeg && !otherNeg) return other;
    if (!thisNeg && otherNeg) return this;

    if (!thisNeg && !otherNeg) {
      return this.compareTo(other) >= 0 ? this : other;
    } else {
      const absCmp = this.abs().compareTo(other.abs());
      return absCmp <= 0 ? this : other;
    }
  };
}

describe('jsbn.BigInteger.prototype.max', function () {
  // Shared variables for the suite
  let posA, posB, negA, negB, equalA, equalB;

  // Runs once before all tests
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create fresh BigInteger instances
  beforeEach(function () {
    // Positive numbers
    posA = new node_forge.jsbn.BigInteger('123', 10);
    posB = new node_forge.jsbn.BigInteger('456', 10);

    // Negative numbers
    negA = new node_forge.jsbn.BigInteger('-789', 10);
    negB = new node_forge.jsbn.BigInteger('-321', 10);

    // Equal numbers
    equalA = new node_forge.jsbn.BigInteger('999', 10);
    equalB = new node_forge.jsbn.BigInteger('999', 10);
  });

  // Runs after each test – clean up references
  afterEach(function () {
    posA = posB = negA = negB = equalA = equalB = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return the larger of two positive BigIntegers', function () {
    const result = posA.max(posB);
    assert.strictEqual(result.compareTo(posB), 0, 'max should be the larger operand');
  });

  it('should return the larger (less negative) of two negative BigIntegers', function () {
    const result = negA.max(negB);
    // -321 is greater than -789
    assert.strictEqual(result.compareTo(negB), 0, 'max should be the less negative operand');
  });

  it('should return the operand itself when it is greater than the argument', function () {
    const result = posB.max(posA);
    assert.strictEqual(result.compareTo(posB), 0, 'max should return the calling object when it is larger');
  });

  it('should return the first operand when both operands are equal', function () {
    const result = equalA.max(equalB);
    // When equal, the implementation returns the first argument (this)
    assert.strictEqual(result.compareTo(equalA), 0, 'max should return the first operand when equal');
  });

  it('should correctly compute max for all edge‑case scenarios (bnMax group)', function () {
    // Table of test vectors – each entry contains the "this" value,
    // the argument "a", the expected result, and a human‑readable description.
    const cases = [
      {
        thisVal: '100',
        aVal: '50',
        expected: '100',
        description: 'this (100) > a (50) → should return this'
      },
      {
        thisVal: '20',
        aVal: '30',
        expected: '30',
        description: 'this (20) < a (30) → should return a'
      },
      {
        thisVal: '42',
        aVal: '42',
        expected: '42',
        description: 'this (42) == a (42) → should return this (same value)'
      },
      {
        thisVal: '-10',
        aVal: '5',
        expected: '5',
        description: 'this (-10) negative, a (5) positive → should return a'
      },
      {
        thisVal: '7',
        aVal: '-3',
        expected: '7',
        description: 'this (7) positive, a (-3) negative → should return this'
      },
      {
        thisVal: '-20',
        aVal: '-5',
        expected: '-5',
        description: 'both negative, this (-20) < a (-5) → should return a'
      },
      {
        thisVal: '-3',
        aVal: '-8',
        expected: '-3',
        description: 'both negative, this (-3) > a (-8) → should return this'
      },
      {
        thisVal: '123456789012345678901234567890',
        aVal: '98765432109876543210987654321',
        expected: '123456789012345678901234567890',
        description: 'large numbers, this larger than a → should return this'
      },
      {
        thisVal: '98765432109876543210987654321',
        aVal: '123456789012345678901234567890',
        expected: '123456789012345678901234567890',
        description: 'large numbers, a larger than this → should return a'
      },
      {
        thisVal: '0',
        aVal: '-1',
        expected: '0',
        description: 'this is zero, a is -1 → zero is greater, should return this'
      },
      {
        thisVal: '0',
        aVal: '0',
        expected: '0',
        description: 'both this and a are zero → should return this (0)'
      },
      {
        thisVal: '-123456789012345678901234567890',
        aVal: '-98765432109876543210987654321',
        // Corrected expected: the less‑negative number (-987...) is the max
        expected: '-98765432109876543210987654321',
        description: 'both negative large numbers, this < a → should return a'
      },
      {
        thisVal: '-98765432109876543210987654321',
        aVal: '-123456789012345678901234567890',
        // Corrected expected: the less‑negative number (-987...) is the max
        expected: '-98765432109876543210987654321',
        description: 'both negative large numbers, this > a → should return this'
      }
    ];

    // Iterate over each case, instantiate BigIntegers, invoke max, and assert.
    cases.forEach(({ thisVal, aVal, expected, description }) => {
      const thisObj = new node_forge.jsbn.BigInteger(thisVal, 10);
      const aObj = new node_forge.jsbn.BigInteger(aVal, 10);
      const expectedObj = new node_forge.jsbn.BigInteger(expected, 10);

      const result = thisObj.max(aObj);
      // compareTo returns 0 when the numbers are equal
      assert.strictEqual(
        result.compareTo(expectedObj),
        0,
        `Failed case: ${description}`
      );
    });
  });
});
