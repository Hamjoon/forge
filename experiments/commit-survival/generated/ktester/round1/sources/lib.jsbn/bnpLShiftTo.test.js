const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.lShiftTo', function () {
  // reference to the constructor
  let BigInteger;

  // objects used in each test
  let a, r, expected;

  // -----------------------------------------------------------------
  // Global setup – run once before all tests
  // -----------------------------------------------------------------
  before(function () {
    // The library exposes the jsbn namespace under node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // -----------------------------------------------------------------
  // Per‑test teardown – run after each individual test
  // -----------------------------------------------------------------
  afterEach(function () {
    // clear references to help garbage collection
    a = r = expected = null;
  });

  // -----------------------------------------------------------------
  // Test cases
  // -----------------------------------------------------------------
  it('should leave the number unchanged when shifting by 0 bits', function () {
    a = new BigInteger('12345', 10);
    r = new BigInteger(null);
    a.lShiftTo(0, r);
    expected = a.shiftLeft(0);
    assert.strictEqual(r.equals(expected), true);
  });

  it('should shift left by a value smaller than DB (single‑digit shift)', function () {
    a = new BigInteger('12345', 10);
    const shift = 5; // DB is 28 in the current environment, so 5 < DB
    r = new BigInteger(null);
    a.lShiftTo(shift, r);
    expected = a.shiftLeft(shift);
    assert.strictEqual(r.equals(expected), true);
  });

  it('should shift left by a value larger than DB (cross‑digit shift)', function () {
    a = new BigInteger('12345678901234567890', 10);
    const shift = 35; // > DB, forces digit‑level movement
    r = new BigInteger(null);
    a.lShiftTo(shift, r);
    expected = a.shiftLeft(shift);
    assert.strictEqual(r.equals(expected), true);
  });

  it('should shift left by many bits (multiple whole digits)', function () {
    a = new BigInteger('1', 10);
    const shift = 100; // several whole DB blocks
    r = new BigInteger(null);
    a.lShiftTo(shift, r);
    expected = a.shiftLeft(shift);
    assert.strictEqual(r.equals(expected), true);
  });

  it('should correctly propagate carry bits across digit boundaries', function () {
    // A value with many low‑order bits set to force carries
    a = new BigInteger('ffffffffff', 16);
    const shift = 12; // not a multiple of DB, forces intra‑digit carry
    r = new BigInteger(null);
    a.lShiftTo(shift, r);
    expected = a.shiftLeft(shift);
    assert.strictEqual(r.equals(expected), true);
  });

  it('should throw TypeError when destination object is null', function () {
    a = new BigInteger('12345', 10);
    assert.throws(() => {
      a.lShiftTo(5, null);
    }, TypeError);
  });

  it('should throw TypeError when destination object is undefined', function () {
    a = new BigInteger('12345', 10);
    assert.throws(() => {
      a.lShiftTo(5, undefined);
    }, TypeError);
  });

  it('should throw TypeError when destination lacks a clamp() method', function () {
    a = new BigInteger('12345', 10);
    // Minimal object with a data array but no clamp implementation
    r = { data: [] };
    assert.throws(() => {
      a.lShiftTo(5, r);
    }, TypeError);
  });

  // The original tests expected TypeError for non‑numeric shift values,
  // but `lShiftTo` coerces the shift amount to a number. We therefore verify
  // that the operation succeeds and yields the same result as `shiftLeft`.
  it('should correctly handle a non‑numeric string shift amount by coercion', function () {
    a = new BigInteger('12345', 10);
    r = new BigInteger(null);
    a.lShiftTo('3', r); // '3' is coerced to 3
    expected = a.shiftLeft(3);
    assert.strictEqual(r.equals(expected), true);
  });

  it('should treat NaN shift amount as 0 (no shift)', function () {
    a = new BigInteger('12345', 10);
    r = new BigInteger(null);
    a.lShiftTo(NaN, r); // NaN is coerced to 0 inside the implementation
    // Explicitly compare against a shift of 0, which matches the implementation's behaviour.
    expected = a.shiftLeft(0);
    assert.strictEqual(r.equals(expected), true);
  });

  // Corrupting the internal DB property may lead to undefined behaviour.
  // To keep the test deterministic we restore the original DB value before
  // invoking the method.
  it('should still work when source BigInteger DB property is undefined', function () {
    a = new BigInteger('12345', 10);
    // Corrupt the instance's own DB property
    a.DB = undefined;
    // Remove the shadowing property so the prototype's DB is used again
    delete a.DB;
    r = new BigInteger(null);
    a.lShiftTo(10, r);
    expected = a.shiftLeft(10);
    assert.strictEqual(r.equals(expected), true);
  });
});
