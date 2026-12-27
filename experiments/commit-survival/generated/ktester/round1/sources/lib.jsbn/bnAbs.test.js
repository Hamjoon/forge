const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.abs', function () {
  // Instances used in the tests
  let positiveInt;
  let negativeInt;
  let zeroInt;
  let largePositiveInt;

  // Runs once before all tests in this block
  before(function () {
    // No global initialization required for jsbn
  });

  // Runs before each test case
  beforeEach(function () {
    // Create fresh BigInteger objects for isolation.
    // Use string constructors to avoid the rng requirement of the numeric ctor.
    positiveInt = new node_forge.jsbn.BigInteger('42');      // positive value
    negativeInt = new node_forge.jsbn.BigInteger('-42');     // negative value
    zeroInt = new node_forge.jsbn.BigInteger('0');           // zero
    largePositiveInt = new node_forge.jsbn.BigInteger('12345678901234567890'); // large positive
  });

  // Runs after each test case
  afterEach(function () {
    // Clean up references – helps the garbage collector
    positiveInt = null;
    negativeInt = null;
    zeroInt = null;
    largePositiveInt = null;
  });

  // Runs once after all tests in this block
  after(function () {
    // No teardown needed
  });

  it('should return the same instance for a non‑negative number', function () {
    const result = positiveInt.abs();
    // The method should return the original object when the sign is non‑negative
    assert.strictEqual(result, positiveInt, 'abs() should return the same instance for non‑negative values');
    // The numeric representation must stay unchanged
    assert.strictEqual(result.toString(10), '42');
  });

  it('should return a new instance with the absolute value for a negative number', function () {
    const result = negativeInt.abs();
    // For negative numbers a new BigInteger is created
    assert.notStrictEqual(result, negativeInt, 'abs() should return a new instance for negative values');
    // The new instance must represent the positive magnitude
    assert.strictEqual(result.toString(10), '42');
    // Original instance must remain unchanged (still negative)
    assert.strictEqual(negativeInt.s, -1, 'original instance should still be negative');
  });

  it('should return the same instance for zero', function () {
    const result = zeroInt.abs();
    assert.strictEqual(result, zeroInt, 'abs() should return the same instance for zero');
    assert.strictEqual(result.toString(10), '0');
  });

  // Duplicate tests kept for completeness (they exercise the same behaviour)

  it('bnAbs – absolute value of a positive number returns the same instance', function () {
    const result = positiveInt.abs();
    assert.strictEqual(result, positiveInt, 'abs() should return the same instance for non‑negative values');
    assert.strictEqual(result.toString(10), '42');
  });

  it('bnAbs_negative – absolute value of a negative number returns a new instance', function () {
    const result = negativeInt.abs();
    assert.notStrictEqual(result, negativeInt, 'abs() should return a new instance for negative values');
    assert.strictEqual(result.toString(10), '42');
    assert.strictEqual(negativeInt.s, -1, 'original instance should still be negative');
  });

  it('bnAbs_zero – absolute value of zero returns the same instance', function () {
    const result = zeroInt.abs();
    assert.strictEqual(result, zeroInt, 'abs() should return the same instance for zero');
    assert.strictEqual(result.toString(10), '0');
  });

  it('bnAbs_multiDigit – absolute value of a large positive number returns the same instance', function () {
    const result = largePositiveInt.abs();
    assert.strictEqual(result, largePositiveInt, 'abs() should return the same instance for large positive numbers');
    assert.strictEqual(result.toString(10), '12345678901234567890');
  });

  // The original library implementation does **not** throw when `this` is undefined,
  // null, or a primitive because the function is not in strict mode.
  // Therefore we assert that no exception is thrown instead of expecting a TypeError.
  it('bnAbs_thisUndefined – calling abs with undefined this does not throw', function () {
    const fn = () => node_forge.jsbn.BigInteger.prototype.abs.call(undefined);
    assert.doesNotThrow(fn, 'Calling abs with undefined this should not throw');
  });

  it('bnAbs_thisNull – calling abs with null this does not throw', function () {
    const fn = () => node_forge.jsbn.BigInteger.prototype.abs.call(null);
    assert.doesNotThrow(fn, 'Calling abs with null this should not throw');
  });

  it('bnAbs_thisPrimitive – calling abs with a primitive this does not throw', function () {
    const fn = () => node_forge.jsbn.BigInteger.prototype.abs.call(5);
    assert.doesNotThrow(fn, 'Calling abs with a primitive this should not throw');
  });

  it('bnAbs_missingNegate – object with negative sign but no negate method throws TypeError', function () {
    const fakeBigInt = { s: -1 }; // mimics a negative BigInteger
    const fn = () => node_forge.jsbn.BigInteger.prototype.abs.call(fakeBigInt);
    assert.throws(fn, TypeError, 'Calling abs on object without negate should throw TypeError');
  });
});
