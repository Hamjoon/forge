const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.modPow', function () {
  // reference to the constructor exported by node‑forge
  let BigInteger;

  // -----------------------------------------------------------------
  // Global setup – runs once before all tests
  // -----------------------------------------------------------------
  before(function () {
    // node_forge.jsbn is the namespace that contains the BigInteger class
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // -----------------------------------------------------------------
  // Per‑test setup – runs before each `it` block
  // -----------------------------------------------------------------
  beforeEach(function () {
    // No per‑test state is required at the moment.
  });

  // -----------------------------------------------------------------
  // Per‑test teardown – runs after each `it` block
  // -----------------------------------------------------------------
  afterEach(function () {
    // Nothing to clean up for these pure‑function tests.
  });

  // -----------------------------------------------------------------
  // Global teardown – runs once after all tests
  // -----------------------------------------------------------------
  after(function () {
    // No global resources to release.
  });

  // -----------------------------------------------------------------
  // Test cases
  // -----------------------------------------------------------------
  it('should compute 2^10 mod 1000 = 24', function () {
    const base = new BigInteger('2');
    const exp = new BigInteger('10');
    const mod = new BigInteger('1000');

    const result = base.modPow(exp, mod);
    assert.strictEqual(result.toString(10), '24');
  });

  it('should handle a moderately large exponent and modulus', function () {
    // Using a smaller exponent to keep native BigInt computation feasible
    const base = new BigInteger('12345678901234567890');
    const exp = new BigInteger('123'); // reduced from 12345 for practicality
    const mod = new BigInteger('987654321');

    const result = base.modPow(exp, mod);

    // Verify against native BigInt (available in Node.js)
    const expected = (BigInt('12345678901234567890') ** BigInt('123')) % BigInt('987654321');
    assert.strictEqual(result.toString(10), expected.toString());
  });

  it('should return 1 when exponent is 0 (any base, modulus > 1)', function () {
    const base = new BigInteger('987654321');
    const exp = new BigInteger('0');
    const mod = new BigInteger('1234567');

    const result = base.modPow(exp, mod);
    assert.strictEqual(result.toString(10), '1');
  });

  it('should return 0 when modulus is zero (invalid operation)', function () {
    const base = new BigInteger('2');
    const exp = new BigInteger('5');
    const mod = new BigInteger('0');

    // The jsbn implementation returns 0 when the modulus is zero.
    const result = base.modPow(exp, mod);
    assert.strictEqual(result.toString(10), '0');
  });
});
