const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.shortValue', function () {
  let BigInteger;

  // -------------------------------------------------------------------------
  // Setup: obtain the constructor from the exported package once for all tests
  // -------------------------------------------------------------------------
  before(function () {
    // The jsbn module is exposed as node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------

  it('should return 0 for the value zero', function () {
    // Use string constructor to avoid needing a random generator
    const bi = new BigInteger('0');
    assert.strictEqual(bi.shortValue(), 0);
  });

  it('should return the same value for small positive numbers that fit in 16 bits', function () {
    const bi = new BigInteger('12345'); // decimal string
    assert.strictEqual(bi.shortValue(), 12345);
  });

  it('should correctly sign‑extend when the low 16 bits have the sign bit set', function () {
    // 0x8000 = 32768 → as a signed 16‑bit integer this is -32768
    const bi = new BigInteger('8000', 16);
    assert.strictEqual(bi.shortValue(), -32768);
  });

  it('should return the low 16 bits of a larger number', function () {
    // Hex string "12345678" → low 16 bits are 0x5678 (22136)
    const bi = new BigInteger('12345678', 16);
    assert.strictEqual(bi.shortValue(), 0x5678);
  });

  it('should work with negative numbers that fit in 16 bits', function () {
    const bi = new BigInteger('-12345'); // decimal string with sign
    assert.strictEqual(bi.shortValue(), -12345);
  });

  it('should return 0 for the value zero (t == 0)', function () {
    // JSON test case: input [] → default zero value
    const bi = new BigInteger('0');
    assert.strictEqual(bi.shortValue(), 0);
  });

  it('should return the low 16 bits of a larger number (positive)', function () {
    // Hex string "12345678" → low 16 bits are 0x5678 (22136)
    const bi = new BigInteger('12345678', 16);
    assert.strictEqual(bi.shortValue(), 0x5678);
  });

  it('should return the low 16 bits of a larger number with sign‑extension', function () {
    // 0x10000 + 0x8000 = 0x18000 → low 16 bits are 0x8000 → -32768
    const bi = new BigInteger('18000', 16);
    assert.strictEqual(bi.shortValue(), -32768);
  });
});
