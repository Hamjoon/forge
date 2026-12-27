const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.gcd', function () {
  let BigInteger, ZERO;

  // Load the constructor and the ZERO constant once for all tests
  before(function () {
    BigInteger = node_forge.jsbn.BigInteger;
    ZERO = node_forge.jsbn.BigInteger.ZERO;
  });

  // Hooks kept for future extensions
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should compute the GCD of two positive integers', function () {
    const a = new BigInteger('48', 10);
    const b = new BigInteger('18', 10);
    const result = a.gcd(b);
    assert.strictEqual(result.toString(10), '6');
  });

  it('should be commutative (gcd(a,b) === gcd(b,a))', function () {
    const a = new BigInteger('48', 10);
    const b = new BigInteger('18', 10);
    const r1 = a.gcd(b);
    const r2 = b.gcd(a);
    assert.strictEqual(r1.toString(10), r2.toString(10));
  });

  it('should return the absolute value when one operand is zero', function () {
    const a = new BigInteger('123456789', 10);
    const result = a.gcd(ZERO);
    assert.strictEqual(result.toString(10), a.abs().toString(10));
  });

  it('should handle negative operands and return a positive GCD', function () {
    const a = new BigInteger('-48', 10);
    const b = new BigInteger('18', 10);
    const result = a.gcd(b);
    assert.strictEqual(result.toString(10), '6');
  });

  it('should return 1 for two coprime numbers (prime inputs)', function () {
    const p = new BigInteger('104729', 10); // 10000th prime
    const q = new BigInteger('104723', 10); // adjacent prime
    const result = p.gcd(q);
    assert.strictEqual(result.toString(10), '1');
  });

  it('should correctly compute GCD for large numbers', function () {
    // a = 10^20, b = 2.5×10^19 → gcd = 2.5×10^19
    const a = new BigInteger('100000000000000000000', 10);
    const b = new BigInteger('25000000000000000000', 10);
    const result = a.gcd(b);
    assert.strictEqual(result.toString(10), '25000000000000000000');
  });

  it('should return 0 when both operands are zero', function () {
    const result = ZERO.gcd(ZERO);
    assert.strictEqual(result.toString(10), '0');
  });
});
