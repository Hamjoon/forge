const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.multiplyLowerTo', function () {
  let BigInteger;

  // Helper to create a BigInteger from a decimal string
  function bi(str) {
    return new BigInteger(str, 10);
  }

  before(function () {
    // Grab the constructor from the exported module
    BigInteger = node_forge.jsbn.BigInteger;
  });

  it('should compute the lower n words of the product correctly (basic case)', function () {
    const a = bi('12345678901234567890');
    const b = bi('98765432109876543210');

    // Full product for reference
    const full = a.multiply(b);

    // Choose n smaller than the total number of words in the product
    const n = 2; // lower 2 words

    // Destination BigInteger for the protected method
    const r = new BigInteger(null);

    // Call the protected method directly
    a.multiplyLowerTo(b, n, r);

    // Expected result: full product modulo 2^(n*DB)
    const mask = BigInteger.ONE.shiftLeft(n * full.DB);
    const expected = full.mod(mask);

    assert.strictEqual(r.toString(10), expected.toString(10));
  });

  it('should handle n larger than the product length (returns full product)', function () {
    const a = bi('12345');
    const b = bi('67890');

    const full = a.multiply(b);
    const n = 10; // deliberately larger than needed

    const r = new BigInteger(null);
    a.multiplyLowerTo(b, n, r);

    // When n exceeds the product size, the result should equal the full product
    assert.strictEqual(r.toString(10), full.toString(10));
  });

  it('should return zero when one operand is zero', function () {
    const a = bi('0');
    const b = bi('987654321');

    const r = new BigInteger(null);
    a.multiplyLowerTo(b, 3, r);

    assert.strictEqual(r.toString(10), '0');
  });

  it('should work with negative numbers (sign handling)', function () {
    const a = bi('-12345');
    const b = bi('6789');

    const full = a.multiply(b);
    const n = 2;
    const r = new BigInteger(null);
    a.multiplyLowerTo(b, n, r);

    const mask = BigInteger.ONE.shiftLeft(n * full.DB);
    const expected = full.mod(mask);
    assert.strictEqual(r.toString(10), expected.toString(10));
  });
});
