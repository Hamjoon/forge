const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.multiplyTo', function () {
  // References that will be reused across the suite
  let BigInteger;
  let a, b, r;

  // Run once before the whole suite
  before(function () {
    // Grab the exported BigInteger constructor from the node‑forge jsbn module
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Run before each individual test
  beforeEach(function () {
    // Fresh operands for every test case
    a = new BigInteger('12345678901234567890'); // decimal string
    b = new BigInteger('98765432109876543210');
    // An empty BigInteger that will receive the multiplication result
    r = new BigInteger(null);
  });

  // Run after each individual test
  afterEach(function () {
    // Clear references to avoid cross‑test contamination
    a = null;
    b = null;
    r = null;
  });

  // -----------------------------------------------------------------
  // Test cases for BigInteger.prototype.multiplyTo
  // -----------------------------------------------------------------

  it('should correctly multiply two positive big integers', function () {
    // Use the regular multiply method as the reference implementation
    const expected = a.multiply(b).toString();

    // Perform the multiplication using multiplyTo
    a.multiplyTo(b, r);

    // Verify the result matches the reference
    assert.strictEqual(r.toString(), expected);
  });

  it('should handle multiplication by zero', function () {
    const zero = new BigInteger('0');
    const expected = '0';

    // a * 0
    a.multiplyTo(zero, r);
    assert.strictEqual(r.toString(), expected);

    // 0 * b (reuse r)
    zero.multiplyTo(b, r);
    assert.strictEqual(r.toString(), expected);
  });

  it('should work when the result object is a separate instance', function () {
    // Keep the original operands for reference
    const expected = a.multiply(b).toString();

    // Clone `a` so that we do not modify the original `a` used for the expected value.
    const aClone = new BigInteger(a.toString());

    // Use a fresh result object (cannot be the same instance as the left operand)
    const result = new BigInteger(null);
    aClone.multiplyTo(b, result);

    // Verify the result matches the reference
    assert.strictEqual(result.toString(), expected);
  });
});
