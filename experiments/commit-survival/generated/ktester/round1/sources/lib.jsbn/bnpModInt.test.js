const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.modInt', function () {
  // Instance of BigInteger that will be used in the tests
  let bi;

  // Runs once before all tests in this suite
  before(function () {
    // No global setup required for this module
  });

  // Runs before each test – create a fresh BigInteger instance
  beforeEach(function () {
    // Positive number for the basic modulo test
    bi = new node_forge.jsbn.BigInteger('12345', 10);
  });

  // Runs after each test – clean up the instance
  afterEach(function () {
    bi = null;
  });

  // Runs once after all tests in this suite
  after(function () {
    // No global teardown required
  });

  it('should return the correct remainder for a positive divisor', function () {
    const result = bi.modInt(1000); // 12345 % 1000 = 345
    assert.strictEqual(result, 345);
  });

  it('should return 0 when the divisor is zero or negative', function () {
    // According to the implementation, n <= 0 returns 0
    assert.strictEqual(bi.modInt(0), 0);
    assert.strictEqual(bi.modInt(-5), 0);
  });

  it('should handle a divisor larger than the internal base (DV)', function () {
    // DV is 1 << dbits (dbits is 28 in node environment, so DV = 2^28)
    // Use a divisor larger than DV to ensure the generic loop still works
    const largeDivisor = Math.pow(2, 30) + 123; // > DV
    const expected = 12345 % largeDivisor;
    const result = bi.modInt(largeDivisor);
    assert.strictEqual(result, expected);
  });

  it('should return a non‑negative remainder for a negative BigInteger', function () {
    const negativeBi = new node_forge.jsbn.BigInteger('-12345', 10);
    const divisor = 1000;
    const result = negativeBi.modInt(divisor);
    // The remainder should be in the range [0, divisor)
    assert.ok(result >= 0 && result < divisor);
  });
});
