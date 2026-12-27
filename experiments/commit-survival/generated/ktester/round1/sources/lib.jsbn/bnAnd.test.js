const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.and', function () {
  // References that will be reused in the individual tests
  let BigInteger;
  let a, b, result;

  // Suite‑level initialization
  before(function () {
    // Grab the constructor exported by node‑forge
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Run before every test case
  beforeEach(function () {
    // Fresh instances for each test – using hexadecimal strings for clarity
    a = new BigInteger('a1b2c3', 16);
    b = new BigInteger('123456', 16);
    result = null;
  });

  // Run after every test case
  afterEach(function () {
    // Release references – helps the garbage collector in long test runs
    a = b = result = null;
  });

  // -----------------------------------------------------------------
  // Individual test cases
  // -----------------------------------------------------------------

  it('bnAnd - basic positive operands (same digit length)', function () {
    // 5 (0b0101) AND 3 (0b0011) = 1 (0b0001)
    const x = new BigInteger('5', 10);
    const y = new BigInteger('3', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '1');
  });

  it('bnAnd - this longer than a (a.t < this.t)', function () {
    // 300,000,000 (0x11E1A300) AND 5 = 0
    const x = new BigInteger('300000000', 10);
    const y = new BigInteger('5', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '0');
  });

  it('bnAnd - a longer than this (a.t > this.t)', function () {
    // 5 AND 300,000,000 = 0
    const x = new BigInteger('5', 10);
    const y = new BigInteger('300000000', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '0');
  });

  it('bnAnd - both operands negative', function () {
    // -5 AND -3 = -7
    const x = new BigInteger('-5', 10);
    const y = new BigInteger('-3', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '-7');
  });

  it('bnAnd - mixed sign (negative & positive)', function () {
    // -5 AND 3 = 3
    const x = new BigInteger('-5', 10);
    const y = new BigInteger('3', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '3');
  });

  it('bnAnd - zero operand (this = 0)', function () {
    // 0 AND 12345 = 0
    const x = new BigInteger('0', 10);
    const y = new BigInteger('12345', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '0');
  });

  it('bnAnd - zero operand (a = 0)', function () {
    // 12345 AND 0 = 0
    const x = new BigInteger('12345', 10);
    const y = new BigInteger('0', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '0');
  });

  it('bnAnd - both operands zero', function () {
    // 0 AND 0 = 0
    const x = new BigInteger('0', 10);
    const y = new BigInteger('0', 10);
    result = x.and(y);
    assert.strictEqual(result.toString(10), '0');
  });

  it('bnAnd - null operand', function () {
    // Calling .and with a null operand should throw TypeError
    const x = new BigInteger('5', 10);
    const y = null;
    assert.throws(() => {
      x.and(y);
    }, TypeError);
  });

  it('bnAnd - undefined operand', function () {
    // Calling .and with undefined should throw TypeError
    const x = new BigInteger('5', 10);
    // intentionally omit the argument to get `undefined`
    assert.throws(() => {
      x.and(undefined);
    }, TypeError);
  });

  it('bnAnd - primitive number operand (not a BigInteger)', function () {
    // Passing a plain number instead of a BigInteger should throw TypeError
    const x = new BigInteger('5', 10);
    const primitive = 3; // number, not BigInteger
    assert.throws(() => {
      x.and(primitive);
    }, TypeError);
  });

  it('bnAnd - this is null', function () {
    // Invoking .and with null as `this` should throw TypeError
    const y = new BigInteger('5', 10);
    assert.throws(() => {
      BigInteger.prototype.and.call(null, y);
    }, TypeError);
  });

  it('bnAnd - this is undefined', function () {
    // Invoking .and with undefined as `this` should throw TypeError
    const y = new BigInteger('5', 10);
    assert.throws(() => {
      BigInteger.prototype.and.call(undefined, y);
    }, TypeError);
  });
});
