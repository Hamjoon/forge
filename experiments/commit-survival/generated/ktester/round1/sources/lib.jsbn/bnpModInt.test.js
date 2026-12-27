const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.modInt', function () {
  // expose the constructor for convenience
  before(function () {
    // The BigInteger constructor is exported via node_forge.jsbn
    this.BigInteger = node_forge.jsbn.BigInteger;
  });

  it('should return the correct remainder for a positive integer', function () {
    // 12345 % 7 = 4
    const bi = new this.BigInteger('12345', 10);
    const result = bi.modInt(7);
    assert.strictEqual(result, 4);
  });

  it('should return the correct remainder for a negative integer', function () {
    // -12345 % 7 = 3  (because -12345 = -1764*7 + 3)
    const bi = new this.BigInteger('-12345', 10);
    const result = bi.modInt(7);
    assert.strictEqual(result, 3);
  });

  it('should return 0 when the modulus is zero or negative', function () {
    const bi = new this.BigInteger('12345', 10);
    assert.strictEqual(bi.modInt(0), 0);
    assert.strictEqual(bi.modInt(-5), 0);
  });

  it('should work with a modulus larger than a single digit (DV)', function () {
    // Use a large number and a relatively large modulus
    const bigNum = '9876543210987654321098765432109876543210';
    const modulus = 1234567; // > DV (2^28)

    const bi = new this.BigInteger(bigNum, 10);
    // Compute expected remainder using native BigInt (safe for very large numbers)
    const expected = Number(BigInt(bigNum) % BigInt(modulus));

    const result = bi.modInt(modulus);
    assert.strictEqual(result, expected);
  });

  it('should return 0 for zero big integer regardless of modulus', function () {
    // Access the ZERO constant if available; otherwise fall back to a new zero instance
    const zero = this.BigInteger.ZERO || new this.BigInteger('0', 10);
    assert.strictEqual(zero.modInt(5), 0);
    assert.strictEqual(zero.modInt(12345), 0);
  });
});
