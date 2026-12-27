const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.toRadix', function () {
  /** @type {node_forge.jsbn.BigInteger} */
  let bigInt;

  // -----------------------------------------------------------------
  // Global setup / teardown (none needed for this suite)
  // -----------------------------------------------------------------
  before(function () {
    // No package‑wide initialization required.
  });

  after(function () {
    // No global cleanup required.
  });

  // -----------------------------------------------------------------
  // Per‑test setup / teardown
  // -----------------------------------------------------------------
  beforeEach(function () {
    // Create a fresh BigInteger instance for each test.
    // The value chosen is large enough to exercise chunking logic.
    bigInt = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
  });

  afterEach(function () {
    // Release the reference – helps the garbage collector.
    bigInt = null;
  });

  // -----------------------------------------------------------------
  // Test cases
  // -----------------------------------------------------------------
  it('should return the same decimal string for base 10', function () {
    const result = bigInt.toRadix(10);
    assert.strictEqual(result, '12345678901234567890');
  });

  it('should correctly convert to hexadecimal (base 16)', function () {
    const result = bigInt.toRadix(16);
    // 12345678901234567890₁₀ == ab54a98ceb1f0ad2₁₆
    assert.strictEqual(result, 'ab54a98ceb1f0ad2');
  });

  it('should correctly convert to binary (base 2)', function () {
    const result = bigInt.toRadix(2);
    // Binary representation of the same number (64 bits)
    const expected =
      '1010101101010100101010011000110011101011000111110000101011010010';
    assert.strictEqual(result, expected);
  });

  it('should handle base‑36 conversion', function () {
    const result = bigInt.toRadix(36);
    // 12345678901234567890₁₀ == 2lsohxawjui8i₃₆ (as produced by node‑forge)
    assert.strictEqual(result, '2lsohxawjui8i');
  });

  it('should return "0" for a zero value', function () {
    const zero = new node_forge.jsbn.BigInteger('0', 10);
    assert.strictEqual(zero.toRadix(10), '0');
  });

  it('should correctly format negative numbers', function () {
    const neg = new node_forge.jsbn.BigInteger('-255', 10);
    assert.strictEqual(neg.toRadix(16), '-ff');
  });

  it('bnpToRadix edge cases and error handling', function () {
    // Each entry describes the integer value, the radix to pass,
    // and the expected result (or expected exception type).
    const cases = [
      // Default radix (null) → base‑10
      { value: '12345', radix: null, expected: '12345' },

      // Invalid radix < 2 → function returns "0"
      { value: '123', radix: 1, expected: '0' },

      // Invalid radix > 36 → function returns "0"
      { value: '456', radix: 37, expected: '0' },

      // Zero value should always yield "0"
      { value: '0', radix: 10, expected: '0' },

      // Base‑36 conversion where the number exceeds the first chunk
      { value: '123456789', radix: 36, expected: '21i3v9' },

      // Small integer binary conversion (13 → 1101)
      { value: '13', radix: 2, expected: '1101' },

      // Hexadecimal conversion of 0x12345678
      { value: '305419896', radix: 16, expected: '12345678' },

      // Octal conversion of 64 → 100
      { value: '64', radix: 8, expected: '100' },

      // Base‑4 conversion of 123 → 1323
      { value: '123', radix: 4, expected: '1323' },

      // Passing NaN as radix should result in "0"
      { value: '0', radix: NaN, expected: '0' },

      // Passing undefined as radix should result in "0"
      { value: '0', radix: undefined, expected: '0' },

      // Passing a non‑numeric string as radix should result in "0"
      { value: '0', radix: 'invalid', expected: '0' }
    ];

    cases.forEach(({ value, radix, expected }) => {
      const bi = new node_forge.jsbn.BigInteger(value, 10);
      const result = bi.toRadix(radix);
      assert.strictEqual(
        result,
        expected,
        `Radix ${radix} conversion of ${value} should be ${expected}`
      );
    });
  });
});
