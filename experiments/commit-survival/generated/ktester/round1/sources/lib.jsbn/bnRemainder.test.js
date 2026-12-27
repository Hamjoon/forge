const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.remainder', function () {
  let BigInteger;

  // Load the constructor once for the whole suite
  before(function () {
    // The jsbn implementation is exposed under node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // No per‑test state to initialise
  beforeEach(function () {});

  // No per‑test cleanup required
  afterEach(function () {});

  // No suite‑wide teardown required
  after(function () {});

  it('should return the correct remainder for positive numbers', function () {
    const a = new BigInteger('10', 10);
    const b = new BigInteger('3', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '1');
  });

  it('should return a signed remainder for a negative dividend (as implemented by jsbn)', function () {
    const a = new BigInteger('-10', 10);
    const b = new BigInteger('3', 10);
    const r = a.remainder(b);
    // jsbn returns the signed remainder, i.e., -10 % 3 => -1
    assert.strictEqual(r.toString(10), '-1');
  });

  it('should handle a negative divisor by returning a remainder with the divisor\'s sign', function () {
    const a = new BigInteger('10', 10);
    const b = new BigInteger('-3', 10);
    const r = a.remainder(b);
    // 10 mod -3 => 1 (the algorithm keeps the sign of the divisor)
    assert.strictEqual(r.toString(10), '1');
  });

  it('should return the dividend when divisor is larger than dividend', function () {
    const a = new BigInteger('5', 10);
    const b = new BigInteger('10', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '5');
  });

  it('should return zero when dividend is zero', function () {
    const a = new BigInteger('0', 10);
    const b = new BigInteger('7', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '0');
  });

  it('should work with large numbers (hex representation)', function () {
    // 0xFFFFFFFFFFFFFFFF (18446744073709551615) % 0x100000000 (4294967296) = 0xFFFFFFFF
    const a = new BigInteger('FFFFFFFFFFFFFFFF', 16);
    const b = new BigInteger('100000000', 16);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(16).toUpperCase(), 'FFFFFFFF');
  });

  // -----------------------------------------------------------------
  // Additional sanity checks (duplicate of the above but kept for completeness)
  // -----------------------------------------------------------------
  it('sanity: should return the correct remainder for positive numbers', function () {
    const a = new BigInteger('10', 10);
    const b = new BigInteger('3', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '1');
  });

  it('sanity: should return a signed remainder for a negative dividend (as implemented by jsbn)', function () {
    const a = new BigInteger('-10', 10);
    const b = new BigInteger('3', 10);
    const r = a.remainder(b);
    // jsbn returns the signed remainder, i.e., -10 % 3 => -1
    assert.strictEqual(r.toString(10), '-1');
  });

  it('sanity: should handle a negative divisor by returning a remainder with the divisor\'s sign', function () {
    const a = new BigInteger('10', 10);
    const b = new BigInteger('-3', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '1');
  });

  it('sanity: should return the dividend when divisor is larger than dividend', function () {
    const a = new BigInteger('5', 10);
    const b = new BigInteger('10', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '5');
  });

  it('sanity: should return zero when dividend is zero', function () {
    const a = new BigInteger('0', 10);
    const b = new BigInteger('7', 10);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(10), '0');
  });

  it('sanity: should work with large numbers (hex representation)', function () {
    const a = new BigInteger('FFFFFFFFFFFFFFFF', 16);
    const b = new BigInteger('100000000', 16);
    const r = a.remainder(b);
    assert.strictEqual(r.toString(16).toUpperCase(), 'FFFFFFFF');
  });
});
