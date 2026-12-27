const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.remainder', function () {
  /** @type {typeof node_forge.jsbn.BigInteger} */
  let BigInteger;
  /** @type {any} */
  let a, b;

  // Load the constructor once for the whole suite
  before(function () {
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Create fresh operands before each test
  beforeEach(function () {
    // defaults are cleared; each test will set its own values
    a = null;
    b = null;
  });

  // Release references after each test (helps GC in long suites)
  afterEach(function () {
    a = null;
    b = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should return the correct remainder for positive numbers', function () {
    a = new BigInteger('20', 10); // dividend
    b = new BigInteger('6', 10);  // divisor
    const r = a.remainder(b);
    // 20 % 6 = 2
    assert.strictEqual(r.toString(10), '2');
  });

  it('should return the dividend when divisor is larger', function () {
    a = new BigInteger('7', 10);
    b = new BigInteger('42', 10);
    const r = a.remainder(b);
    // 7 % 42 = 7
    assert.strictEqual(r.toString(10), '7');
  });

  it('should preserve the sign of a negative dividend', function () {
    a = new BigInteger('-20', 10);
    b = new BigInteger('6', 10);
    const r = a.remainder(b);
    // In jsbn, remainder keeps the sign of the dividend: -20 % 6 = -2
    assert.strictEqual(r.toString(10), '-2');
  });

  it('should return zero when dividend is a multiple of divisor', function () {
    a = new BigInteger('100', 10);
    b = new BigInteger('25', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '0');
  });

  it('should return zero when divisor is zero (behaviour defined by jsbn)', function () {
    a = new BigInteger('123', 10);
    b = new BigInteger('0', 10);
    const r = a.remainder(b);
    // jsbn returns a zero‑length BigInteger which prints as "0"
    assert.strictEqual(r.toString(10), '0');
  });
});
