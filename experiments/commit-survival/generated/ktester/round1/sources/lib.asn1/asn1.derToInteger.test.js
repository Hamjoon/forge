const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.derToInteger', function () {
  let asn1, util;

  // Runs once before all tests
  before(function () {
    asn1 = node_forge.asn1;
    util = node_forge.util;
  });

  // Runs before each test (nothing special needed here)
  beforeEach(function () {});

  // Runs after each test (nothing special needed here)
  afterEach(function () {});

  // Runs once after all tests (nothing special needed here)
  after(function () {});

  it('should decode a positive 1‑byte integer', function () {
    // 0x05 => 5
    const buf = util.createBuffer('\x05');
    const result = asn1.derToInteger(buf);
    assert.strictEqual(result, 5);
  });

  it('should decode a negative 1‑byte integer', function () {
    // 0xFB => -5 (two’s complement)
    const buf = util.createBuffer('\xFB');
    const result = asn1.derToInteger(buf);
    assert.strictEqual(result, -5);
  });

  it('should decode a positive 2‑byte integer', function () {
    // 0x01 0x2C => 300
    const buf = util.createBuffer('\x01\x2C');
    const result = asn1.derToInteger(buf);
    assert.strictEqual(result, 300);
  });

  it('should decode a negative 2‑byte integer', function () {
    // 0xFE 0xD4 => -300 (two’s complement)
    const buf = util.createBuffer('\xFE\xD4');
    const result = asn1.derToInteger(buf);
    assert.strictEqual(result, -300);
  });

  it('should accept a raw string as input', function () {
    // raw string "\x01\x2C" is the same as the buffer above
    const result = asn1.derToInteger('\x01\x2C');
    assert.strictEqual(result, 300);
  });

  it('should throw an error for integers larger than 32 bits', function () {
    // 5‑byte value (40 bits) – exceeds the 32‑bit limit
    const buf = util.createBuffer('\x01\x02\x03\x04\x05');
    assert.throws(
      () => asn1.derToInteger(buf),
      function (err) {
        return err instanceof Error &&
               err.message === 'Integer too large; max is 32-bits.';
      },
      'Expected an error about integer size'
    );
  });

  it('should correctly decode various DER integer representations', function () {
    const cases = [
      // 1‑byte positive integer (0x7F)
      { value: '\x7F', expected: 127, description: 'single‑byte positive integer' },

      // 1‑byte negative integer (0xFF => -1)
      { value: '\xFF', expected: -1, description: 'single‑byte negative integer' },

      // 2‑byte positive integer (0x0100 => 256)
      { value: '\x01\x00', expected: 256, description: 'two‑byte positive integer 0x0100' },

      // 2‑byte negative integer (0xFF7F => -129)
      { value: '\xFF\x7F', expected: -129, description: 'two‑byte negative integer 0xFF7F' },

      // Maximum 32‑bit signed positive (0x7FFFFFFF)
      { value: '\x7F\xFF\xFF\xFF', expected: 2147483647, description: 'max 32‑bit positive integer' },

      // Minimum 32‑bit signed negative (0x80000000)
      { value: '\x80\x00\x00\x00', expected: -2147483648, description: 'min 32‑bit negative integer' },

      // 5‑byte value exceeds 32‑bit limit → error
      {
        value: '\x00\x01\x00\x00\x00',
        expectedError: 'Integer too large; max is 32-bits.',
        description: 'five‑byte integer exceeds 32‑bit limit'
      },

      // Empty string → error (forge does not support zero‑length integer)
      {
        value: '',
        expectedError: 'Only 8, 16, 24, or 32 bits supported: 0',
        description: 'empty string (zero‑length integer)'
      },

      // Buffer input (forge.util.createBuffer)
      { value: util.createBuffer('\x01\x00'), expected: 256, description: 'buffer input' },

      // Single‑byte zero (0x00)
      { value: '\x00', expected: 0, description: 'single‑byte zero' },

      // Leading zero required for positive 0x0080 => 128
      { value: '\x00\x80', expected: 128, description: 'two‑byte positive with leading zero (0x0080)' },

      // Single‑byte negative 0x80 => -128
      { value: '\x80', expected: -128, description: 'single‑byte negative 0x80' },

      // Extra sign byte (0xFF80) should still be -128
      { value: '\xFF\x80', expected: -128, description: 'two‑byte negative with extra 0xFF sign byte' },

      // Negative 0xFF00 => -256
      { value: '\xFF\x00', expected: -256, description: 'two‑byte negative integer 0xFF00' },

      // Three‑byte positive (0x010203 => 66051)
      { value: '\x01\x02\x03', expected: 66051, description: 'three‑byte positive integer' },

      // Non‑minimal leading zeros (0x00000100) → 256
      { value: '\x00\x00\x01\x00', expected: 256, description: 'four‑byte integer with leading zeros' },

      // Empty Forge buffer → error (same reason as empty string)
      {
        value: util.createBuffer(''),
        expectedError: 'Only 8, 16, 24, or 32 bits supported: 0',
        description: 'empty Forge buffer'
      },

      // Invalid type (number) → TypeError
      {
        value: 12345,
        expectedError: 'bytes.length is not a function',
        description: 'invalid argument type (number)'
      }
    ];

    // Iterate over the table and assert expected behaviour
    cases.forEach((c) => {
      if (c.expectedError) {
        // Expect the function to throw with the exact message
        assert.throws(
          () => asn1.derToInteger(c.value),
          (err) => err instanceof Error && err.message === c.expectedError,
          `Expected error "${c.expectedError}" for case: ${c.description}`
        );
      } else {
        // Normal decoding – result must match the expected integer
        const result = asn1.derToInteger(c.value);
        assert.strictEqual(
          result,
          c.expected,
          `Incorrect decoding for case: ${c.description}`
        );
      }
    });
  });
});
