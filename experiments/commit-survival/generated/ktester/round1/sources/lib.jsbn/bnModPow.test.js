const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.modPow', function () {
  // Shared variable for the suite
  let BigInteger;

  before(function () {
    // Grab the constructor from the exported namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  after(function () {
    // Reset the reference – not strictly required but mirrors the lifecycle
    BigInteger = null;
  });

  it('should compute 2^10 mod 1000 correctly', function () {
    const base = new BigInteger('2');
    const exp = new BigInteger('10');
    const mod = new BigInteger('1000');
    const result = base.modPow(exp, mod);
    assert.strictEqual(result.toString(10), '24');
  });

  it('should return 1 when exponent is zero (any modulus)', function () {
    const base = new BigInteger('12345678901234567890');
    const exp = new BigInteger('0');
    const mod = new BigInteger('987654321');
    const result = base.modPow(exp, mod);
    // 1 mod m is still 1
    assert.strictEqual(result.toString(10), '1');
  });

  it('should handle a large exponent and modulus (odd modulus uses Montgomery)', function () {
    // Use a 128‑bit prime as modulus to force Montgomery reduction
    const modHex = 'FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD1';
    const base = new BigInteger('2');
    const exp = new BigInteger('123456789012345678901234567890');
    const mod = new BigInteger(modHex, 16);
    const result = base.modPow(exp, mod);
    // Verify that result is a valid BigInteger and fits within the modulus
    assert.ok(result instanceof BigInteger);
    // The result must be less than the modulus
    assert.ok(result.compareTo(mod) < 0);
  });

  it('should correctly compute when modulus is even (uses Classic reduction)', function () {
    const base = new BigInteger('7');
    const exp = new BigInteger('13');
    const mod = new BigInteger('20'); // even modulus
    const result = base.modPow(exp, mod);
    // 7^13 mod 20 = 7 (cycle length 4, 13 % 4 = 1)
    assert.strictEqual(result.toString(10), '7');
  });

  it('should be chainable and not modify the original operands', function () {
    const base = new BigInteger('5');
    const exp = new BigInteger('3');
    const mod = new BigInteger('13');
    const result = base.modPow(exp, mod);
    // Verify original objects unchanged
    assert.strictEqual(base.toString(10), '5');
    assert.strictEqual(exp.toString(10), '3');
    assert.strictEqual(mod.toString(10), '13');
    // 5^3 = 125, 125 mod 13 = 8
    assert.strictEqual(result.toString(10), '8');
  });
});
