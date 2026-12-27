const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.multiply', function () {
  let BigInteger;

  // -------------------------------------------------------------------------
  // Global setup – obtain a reference to the constructor once for all tests
  // -------------------------------------------------------------------------
  before(function () {
    // The constructor is exported via the jsbn namespace of node‑forge
    BigInteger = node_forge.jsbn.BigInteger;
    // sanity check that we really have the constructor
    assert.ok(typeof BigInteger === 'function', 'BigInteger constructor should be available');
  });

  // -------------------------------------------------------------------------
  // Per‑test setup – nothing special needed, but the hooks are kept for symmetry
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // No mutable global state to initialise
  });

  afterEach(function () {
    // No cleanup required after each test
  });

  after(function () {
    // No global teardown required
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should multiply two positive integers correctly', function () {
    const a = new BigInteger('12345', 10);
    const b = new BigInteger('6789', 10);
    const result = a.multiply(b);
    // 12345 * 6789 = 83 810 205
    assert.strictEqual(result.toString(10), '83810205');
    // ensure original operands are unchanged
    assert.strictEqual(a.toString(10), '12345');
    assert.strictEqual(b.toString(10), '6789');
  });

  it('should return zero when multiplying by zero', function () {
    const a = new BigInteger('987654321', 10);
    const zero = new BigInteger('0', 10);
    const result = a.multiply(zero);
    assert.strictEqual(result.toString(10), '0');
  });

  it('should handle multiplication with negative numbers', function () {
    const neg = new BigInteger('-123', 10);
    const pos = new BigInteger('456', 10);
    const result = neg.multiply(pos);
    // -123 * 456 = -56 088
    assert.strictEqual(result.toString(10), '-56088');
  });

  it('should correctly multiply large integers beyond the safe JS number range', function () {
    // Use native BigInt to compute the expected value (available in Node.js)
    const aStr = '123456789012345678901234567890';
    const bStr = '987654321098765432109876543210';
    const expected = (BigInt(aStr) * BigInt(bStr)).toString();

    const a = new BigInteger(aStr, 10);
    const b = new BigInteger(bStr, 10);
    const result = a.multiply(b);

    assert.strictEqual(result.toString(10), expected);
  });

  it('should not modify the operands after multiplication', function () {
    const a = new BigInteger('111111111111111111111111111111', 10);
    const b = new BigInteger('222222222222222222222222222222', 10);
    const aBefore = a.toString(10);
    const bBefore = b.toString(10);

    a.multiply(b); // discard result on purpose

    assert.strictEqual(a.toString(10), aBefore, 'operand a should stay unchanged');
    assert.strictEqual(b.toString(10), bBefore, 'operand b should stay unchanged');
  });
});
