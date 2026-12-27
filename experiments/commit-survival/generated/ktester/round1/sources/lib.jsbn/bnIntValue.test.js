const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.intValue', function () {
  // No global setup required for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should return 0 for a zero BigInteger', function () {
    // Construct using a string to avoid the `nextBytes` issue when passing a raw number.
    const bi = new node_forge.jsbn.BigInteger('0', 10);
    assert.strictEqual(bi.intValue(), 0);
  });

  it('should return the correct value for a small positive integer', function () {
    const bi = new node_forge.jsbn.BigInteger('123', 10);
    assert.strictEqual(bi.intValue(), 123);
  });

  it('should return the correct value for a small negative integer', function () {
    const bi = new node_forge.jsbn.BigInteger('-123', 10);
    assert.strictEqual(bi.intValue(), -123);
  });

  it('should correctly handle values that span more than one digit (positive)', function () {
    // 2^30 = 1073741824, which requires two internal digits with DB = 26 (in this library version)
    const bi = new node_forge.jsbn.BigInteger('1073741824', 10);
    assert.strictEqual(bi.intValue(), 1073741824);
  });

  it('should correctly handle values that span more than one digit (negative)', function () {
    // -(2^30) = -1073741824
    const bi = new node_forge.jsbn.BigInteger('-1073741824', 10);
    assert.strictEqual(bi.intValue(), -1073741824);
  });

  it('should return the large negative overflow value for -1 (single‑digit negative)', function () {
    // For -1 the library stores data[0] = 0, s = -1, t = 1.
    // intValue() therefore returns data[0] - DV, where DV = 1 << DB.
    const bi = new node_forge.jsbn.BigInteger('-1', 10);
    const expected = -(1 << node_forge.jsbn.BigInteger.prototype.DB);
    assert.strictEqual(bi.intValue(), expected);
  });

  it('should return data[0] - DV for a negative sign with a single digit (t == 1)', function () {
    // Start from a valid BigInteger and then manually tweak the internal fields.
    const bi = new node_forge.jsbn.BigInteger('0', 10);
    const DB = node_forge.jsbn.BigInteger.prototype.DB;
    const DV = 1 << DB;
    bi.t = 1;           // exactly one digit
    bi.s = -1;          // negative sign
    bi.data = [5];      // data[0] = 5
    const expected = 5 - DV; // per the implementation: data[0] - DV
    assert.strictEqual(bi.intValue(), expected);
  });

  it('should throw TypeError when internal data array is null (t == 1, s >= 0)', function () {
    // Construct a valid BigInteger and then corrupt its internal array.
    const bi = new node_forge.jsbn.BigInteger('0', 10);
    bi.t = 1;   // one digit expected
    bi.s = 0;   // non‑negative sign
    bi.data = null; // corrupt the internal array
    assert.throws(() => bi.intValue(), TypeError);
  });
});
