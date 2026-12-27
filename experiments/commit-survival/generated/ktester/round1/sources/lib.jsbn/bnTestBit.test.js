const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.testBit', function () {
  let posInt, negOne, zero;

  // Runs before each test case
  beforeEach(function () {
    // Positive integer 5 (binary 101)
    posInt = new node_forge.jsbn.BigInteger('5', 10);
    // Negative integer -1 (all bits set)
    negOne = new node_forge.jsbn.BigInteger('-1', 10);
    // Zero
    zero = new node_forge.jsbn.BigInteger('0', 10);
  });

  // Runs after each test case
  afterEach(function () {
    posInt = null;
    negOne = null;
    zero = null;
  });

  it('should correctly report bits for a positive number', function () {
    // 5 = 0b101
    assert.strictEqual(posInt.testBit(0), true, 'bit 0 of 5 should be set');
    assert.strictEqual(posInt.testBit(1), false, 'bit 1 of 5 should be clear');
    assert.strictEqual(posInt.testBit(2), true, 'bit 2 of 5 should be set');
    // Bits beyond the most‑significant bit of a positive number are 0
    assert.strictEqual(posInt.testBit(10), false, 'bits beyond length should be clear for positive numbers');
  });

  it('should treat all high bits as set for a negative number (sign extension)', function () {
    // -1 has all bits set in two’s‑complement representation
    assert.strictEqual(negOne.testBit(0), true, '-1 bit 0 should be set');
    assert.strictEqual(negOne.testBit(31), true, '-1 bit 31 should be set');
    assert.strictEqual(negOne.testBit(1000), true, '-1 high bit should be set due to sign extension');
  });

  it('should correctly handle zero (no bits set)', function () {
    assert.strictEqual(zero.testBit(0), false, 'zero bit 0 should be clear');
    assert.strictEqual(zero.testBit(5), false, 'zero bit 5 should be clear');
  });

  it('bit -5 should be false', function () {
    assert.strictEqual(posInt.testBit(-5), false);
  });

  it('should throw TypeError when called with null as this', function () {
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.testBit.call(null, 0);
    }, TypeError);
  });

  it('should throw TypeError when called with undefined as this', function () {
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.testBit.call(undefined, 123);
    }, TypeError);
  });

  it('plain object without required properties should throw TypeError', function () {
    const bogus = { foo: 'bar' };
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.testBit.call(bogus, 5);
    }, TypeError);
  });

  it('object with DB and t but missing data array should throw TypeError', function () {
    const incomplete = { DB: 28, t: 1, s: 0 };
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.testBit.call(incomplete, -1);
    }, TypeError);
  });

  it('should propagate error thrown from valueOf', function () {
    const bad = {
      valueOf: () => { throw new Error('invalid conversion'); }
    };
    assert.throws(() => {
      posInt.testBit(bad);
    }, /invalid conversion/);
  });

  it('should propagate error thrown from toString', function () {
    const bad = {
      toString: () => { throw new Error('bad toString'); }
    };
    assert.throws(() => {
      posInt.testBit(bad);
    }, /bad toString/);
  });
});
