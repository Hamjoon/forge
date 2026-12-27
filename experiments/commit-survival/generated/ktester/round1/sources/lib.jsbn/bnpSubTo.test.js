const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.subTo', function () {
  let a, b, r; // a = this, b = subtrahend, r = result holder

  // Runs once before all tests
  before(function () {
    // No global initialization needed
  });

  // Runs before each test case
  beforeEach(function () {
    // Fresh result object for every test
    r = new node_forge.jsbn.BigInteger(null);
  });

  // Runs after each test case
  afterEach(function () {
    // Clear references (helps GC in long suites)
    a = b = r = null;
  });

  // Runs once after all tests
  after(function () {
    // No cleanup required
  });

  it('should subtract a smaller positive integer correctly', function () {
    a = new node_forge.jsbn.BigInteger('12345', 10);
    b = new node_forge.jsbn.BigInteger('123', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '12222');
  });

  it('should handle subtraction that requires borrowing across digits', function () {
    a = new node_forge.jsbn.BigInteger('1000', 10);
    b = new node_forge.jsbn.BigInteger('1', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '999');
  });

  it('should produce a negative result when subtrahend is larger', function () {
    a = new node_forge.jsbn.BigInteger('5', 10);
    b = new node_forge.jsbn.BigInteger('10', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-5');
  });

  it('should correctly subtract when the minuend is negative', function () {
    a = new node_forge.jsbn.BigInteger('-50', 10);
    b = new node_forge.jsbn.BigInteger('20', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-70');
  });

  it('should correctly subtract a negative subtrahend (effectively addition)', function () {
    a = new node_forge.jsbn.BigInteger('30', 10);
    b = new node_forge.jsbn.BigInteger('-15', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '45');
  });

  it('should return zero when both operands are zero', function () {
    a = new node_forge.jsbn.BigInteger('0', 10);
    b = new node_forge.jsbn.BigInteger('0', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '0');
  });

  it('equal length, no borrow (5000 - 1234 = 3766)', function () {
    a = new node_forge.jsbn.BigInteger('5000', 10);
    b = new node_forge.jsbn.BigInteger('1234', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '3766');
  });

  it('equal length, negative result with borrow (1234 - 5000 = -3766)', function () {
    a = new node_forge.jsbn.BigInteger('1234', 10);
    b = new node_forge.jsbn.BigInteger('5000', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-3766');
  });

  it('a.t < this.t (different lengths, positive result) (65536 - 1 = 65535)', function () {
    a = new node_forge.jsbn.BigInteger('65536', 10);
    b = new node_forge.jsbn.BigInteger('1', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '65535');
  });

  it('a.t > this.t (different lengths, negative result) (1 - 65536 = -65535)', function () {
    a = new node_forge.jsbn.BigInteger('1', 10);
    b = new node_forge.jsbn.BigInteger('65536', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-65535');
  });

  it('force the `c > 0` branch by tweaking digit size', function () {
    // Preserve original digit constants
    const origDB = node_forge.jsbn.BigInteger.prototype.DB;
    const origDM = node_forge.jsbn.BigInteger.prototype.DM;
    const origDV = node_forge.jsbn.BigInteger.prototype.DV;

    try {
      // Reduce the digit size so that a positive carry appears after the loop
      node_forge.jsbn.BigInteger.prototype.DB = 4;               // 4 bits per digit
      node_forge.jsbn.BigInteger.prototype.DM = (1 << 4) - 1;    // 0b1111 = 15
      node_forge.jsbn.BigInteger.prototype.DV = 1 << 4;         // 16

      // Construct a non‑standard minuend with sign = 1 to trigger c > 0
      a = new node_forge.jsbn.BigInteger(null);
      a.t = 1;
      a.s = 1;               // non‑standard sign (normally 0 or -1)
      a.data = [0];

      // Subtrahend is zero
      b = new node_forge.jsbn.BigInteger(null);
      b.t = 1;
      b.s = 0;
      b.data = [0];

      a.subTo(b, r);
      // With the altered digit size the resulting value is 16 (decimal)
      assert.strictEqual(r.toString(10), '16');
    } finally {
      // Restore the original digit constants so later tests are unaffected
      node_forge.jsbn.BigInteger.prototype.DB = origDB;
      node_forge.jsbn.BigInteger.prototype.DM = origDM;
      node_forge.jsbn.BigInteger.prototype.DV = origDV;
    }
  });

  it('equal length, zero result (123456789 - 123456789 = 0)', function () {
    a = new node_forge.jsbn.BigInteger('123456789', 10);
    b = new node_forge.jsbn.BigInteger('123456789', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '0');
  });

  it('equal length, negative result with c == -1 (1000 - 1001 = -1)', function () {
    a = new node_forge.jsbn.BigInteger('1000', 10);
    b = new node_forge.jsbn.BigInteger('1001', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-1');
  });

  it('a.t > this.t, negative result with c == -1 (0 - 1 = -1)', function () {
    a = new node_forge.jsbn.BigInteger('0', 10);
    b = new node_forge.jsbn.BigInteger('1', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-1');
  });

  it('subtrahend zero (987654321 - 0 = 987654321)', function () {
    a = new node_forge.jsbn.BigInteger('987654321', 10);
    b = new node_forge.jsbn.BigInteger('0', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '987654321');
  });

  it('minuend zero (0 - 12345 = -12345)', function () {
    a = new node_forge.jsbn.BigInteger('0', 10);
    b = new node_forge.jsbn.BigInteger('12345', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-12345');
  });

  it('both operands negative, result negative (-12345 - (-6789) = -5556)', function () {
    a = new node_forge.jsbn.BigInteger('-12345', 10);
    b = new node_forge.jsbn.BigInteger('-6789', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '-5556');
  });

  it('both operands negative, result positive (-5 - (-10) = 5)', function () {
    a = new node_forge.jsbn.BigInteger('-5', 10);
    b = new node_forge.jsbn.BigInteger('-10', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '5');
  });

  it('multi‑digit borrow propagation (268435456 - 1 = 268435455)', function () {
    a = new node_forge.jsbn.BigInteger('268435456', 10);
    b = new node_forge.jsbn.BigInteger('1', 10);
    a.subTo(b, r);
    assert.strictEqual(r.toString(10), '268435455');
  });

  it('subtrahend is null should throw an error', function () {
    a = new node_forge.jsbn.BigInteger('12345', 10);
    b = null;
    assert.throws(() => {
      a.subTo(b, r);
    });
  });

  it('subtrahend is undefined should throw an error', function () {
    a = new node_forge.jsbn.BigInteger('98765', 10);
    b = undefined;
    assert.throws(() => {
      a.subTo(b, r);
    });
  });

  it('subtrahend is a primitive number should throw an error', function () {
    a = new node_forge.jsbn.BigInteger('5000', 10);
    b = 42; // primitive, not a BigInteger
    assert.throws(() => {
      a.subTo(b, r);
    });
  });

  it('result argument is null should throw an error', function () {
    a = new node_forge.jsbn.BigInteger('1000', 10);
    b = new node_forge.jsbn.BigInteger('1', 10);
    const nullResult = null;
    assert.throws(() => {
      a.subTo(b, nullResult);
    });
  });

  it('calling subTo with a null `this` context should throw an error', function () {
    const minuend = new node_forge.jsbn.BigInteger('1', 10);
    const subtrahend = new node_forge.jsbn.BigInteger('1', 10);
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.subTo.call(null, subtrahend, r);
    });
  });
});
