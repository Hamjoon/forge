const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper to create a BigInteger from a JavaScript number.
 * node‑forge expects the value as a string together with a radix.
 */
function bigIntFromNumber(n) {
  return new BigInteger(n.toString(), 10);
}

/**
 * Emulate the behaviour of jsbn's shortValue:
 *   (data[0] << 16) >> 16
 * i.e. take the low 16 bits and sign‑extend them to a 32‑bit signed integer.
 */
function expectedShortValue(n) {
  return ((n & 0xFFFF) << 16) >> 16;
}

describe('jsbn.BigInteger.prototype.shortValue', function () {
  // No special global setup is required for these tests
  before(function () { /* runs once before the first test */ });
  beforeEach(function () { /* runs before each test */ });
  afterEach(function () { /* runs after each test */ });
  after(function () { /* runs once after the last test */ });

  it('should return 0 for a zero value', function () {
    const bi = bigIntFromNumber(0);
    assert.strictEqual(bi.shortValue(), 0);
  });

  it('should return the correct 16‑bit signed value for a positive number', function () {
    const value = 0x1234; // 4660 decimal, fits in 16 bits
    const bi = bigIntFromNumber(value);
    assert.strictEqual(bi.shortValue(), value);
  });

  it('should return -1 for a value of -1', function () {
    const bi = bigIntFromNumber(-1);
    // -1 fits in a single digit and should be sign‑extended correctly
    assert.strictEqual(bi.shortValue(), -1);
  });

  it('should return the correct 16‑bit signed value for a negative number', function () {
    const value = -12345; // fits in a single digit
    const bi = bigIntFromNumber(value);
    // shortValue should preserve the sign and lower 16 bits
    assert.strictEqual(bi.shortValue(), value);
  });

  // Additional exhaustive checks using the helper functions
  const testValues = [
    0,
    0x1234,
    -1,
    -12345,
    0x7FFF,   // max positive 16‑bit
    -0x8000,  // min negative 16‑bit
    0x8000,   // sign‑bit set, should become -32768 after sign‑extension
    0xFFFF,   // -1 when sign‑extended
    0x10000,  // wraps around to 0
    -0x10001  // wraps around to -1
  ];

  testValues.forEach((value) => {
    it(`shortValue(${value}) should match expected behavior`, function () {
      const bi = bigIntFromNumber(value);
      const actual = bi.shortValue();
      const expected = expectedShortValue(value);
      assert.strictEqual(
        actual,
        expected,
        `shortValue(${value}) expected ${expected} but got ${actual}`
      );
    });
  });
});
