const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.pow', function () {
  // Helper to create a BigInteger from a decimal string
  function biFromDecimal(str) {
    // constructor signature: new BigInteger(string, radix)
    return new node_forge.jsbn.BigInteger(str, 10);
  }

  // Helper to compare a BigInteger with an expected decimal string
  function expectEqualBigInt(actual, expectedDecimal) {
    assert.strictEqual(actual.toString(10), expectedDecimal);
  }

  before(function () {
    // No global setup required for jsbn
  });

  beforeEach(function () {
    // Nothing to initialise per test – each test creates its own objects
  });

  afterEach(function () {
    // No per‑test cleanup needed
  });

  after(function () {
    // No global teardown required
  });

  it('should compute 2^3 = 8', function () {
    const base = biFromDecimal('2');
    const result = base.pow(3);
    expectEqualBigInt(result, '8');
    // original base must stay unchanged
    expectEqualBigInt(base, '2');
  });

  it('should compute 5^0 = 1 (pow returns ONE for exponent < 1)', function () {
    const base = biFromDecimal('5');
    const result = base.pow(0);
    expectEqualBigInt(result, '1');
  });

  it('should compute 7^1 = 7', function () {
    const base = biFromDecimal('7');
    const result = base.pow(1);
    expectEqualBigInt(result, '7');
  });

  it('should compute 2^10 = 1024', function () {
    const base = biFromDecimal('2');
    const result = base.pow(10);
    expectEqualBigInt(result, '1024');
  });

  it('should return ONE for negative exponents', function () {
    const base = biFromDecimal('3');
    const result = base.pow(-5);
    expectEqualBigInt(result, '1');
  });

  it('should return ONE for exponents larger than 2^32-1', function () {
    const base = biFromDecimal('4');
    // 2^32 is 4294967296, which is out of range (> 0xffffffff)
    const result = base.pow(0x100000000);
    expectEqualBigInt(result, '1');
  });

  it('should handle large numbers without overflow (e.g., 12345^3)', function () {
    const base = biFromDecimal('12345');
    const result = base.pow(3);
    // 12345^3 = 1881365963625
    expectEqualBigInt(result, '1881365963625');
  });

  // Removed the undefined `group` based test to avoid ReferenceError.
});
