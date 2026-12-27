const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.compareTo', function () {
  // Reference to the constructor for convenience
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // The jsbn library is exposed via node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each individual test
  beforeEach(function () {
    // No per‑test state needed yet; placeholder kept for future extensions
  });

  // Runs after each individual test
  afterEach(function () {
    // No cleanup required
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return 0 when two equal positive numbers are compared', function () {
    const a = new BigInteger('12345678901234567890', 10);
    const b = new BigInteger('12345678901234567890', 10);
    assert.strictEqual(a.compareTo(b), 0);
    assert.strictEqual(b.compareTo(a), 0);
  });

  it('should return a positive number when the left operand is greater (positive)', function () {
    const larger = new BigInteger('98765432109876543210', 10);
    const smaller = new BigInteger('12345678901234567890', 10);
    assert.ok(larger.compareTo(smaller) > 0);
    // The opposite direction must be negative
    assert.ok(smaller.compareTo(larger) < 0);
  });

  it('should correctly compare a positive number with a negative number', function () {
    const pos = new BigInteger('12345', 10);
    const neg = new BigInteger('-12345', 10);
    assert.ok(pos.compareTo(neg) > 0);
    assert.ok(neg.compareTo(pos) < 0);
  });

  it('should correctly compare two negative numbers', function () {
    const negA = new BigInteger('-5000', 10);
    const negB = new BigInteger('-6000', 10);
    // -5000 > -6000, so compareTo should be positive
    assert.ok(negA.compareTo(negB) > 0);
    // Reverse should be negative
    assert.ok(negB.compareTo(negA) < 0);
  });

  it('should treat zero as the neutral element', function () {
    const zero = new BigInteger('0', 10);
    const pos = new BigInteger('42', 10);
    const neg = new BigInteger('-42', 10);

    assert.strictEqual(zero.compareTo(zero), 0);
    assert.ok(pos.compareTo(zero) > 0);
    assert.ok(zero.compareTo(pos) < 0);
    assert.ok(neg.compareTo(zero) < 0);
    assert.ok(zero.compareTo(neg) > 0);
  });

  it('should handle numbers with different internal digit lengths', function () {
    // Create a number that spans multiple internal "digits"
    const big = new BigInteger('123456789012345678901234567890', 10);
    const small = new BigInteger('1234567890', 10);
    assert.ok(big.compareTo(small) > 0);
    assert.ok(small.compareTo(big) < 0);
  });

  it('should return 0 when comparing an object to itself', function () {
    const a = new BigInteger('99999999999999999999', 10);
    assert.strictEqual(a.compareTo(a), 0);
  });
});
