const assert = require('assert');
const node_forge = require('node-forge');

describe('util.int32ToBytes', function () {
  // No special setup/teardown required for this pure function
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper that converts the binary‑encoded string returned by int32ToBytes
   * into an array of unsigned byte values.
   *
   * @param {string} str - binary string where each character represents a byte
   * @returns {number[]} array of byte values (0‑255)
   */
  function strToBytes(str) {
    const out = [];
    for (let i = 0; i < str.length; ++i) {
      out.push(str.charCodeAt(i));
    }
    return out;
  }

  // -------------------------------------------------------------------------
  // Test cases used by the later “variety of numeric inputs” test
  // -------------------------------------------------------------------------
  const normalCases = [
    {
      input: 0x12345678,
      expected: "\x12\x34\x56\x78",
      description: 'positive integer 0x12345678'
    },
    {
      input: 0,
      expected: "\x00\x00\x00\x00",
      description: 'zero'
    },
    {
      input: 0xFFFFFFFF,
      expected: "\xFF\xFF\xFF\xFF",
      description: 'maximum unsigned 32‑bit value'
    },
    {
      input: -1,
      expected: "\xFF\xFF\xFF\xFF",
      description: 'negative -1 (two’s complement)'
    },
    {
      input: -0x80000000,
      expected: "\x80\x00\x00\x00",
      description: 'minimum signed 32‑bit integer'
    }
  ];

  const nonNumericCases = [
    { input: null, description: 'null' },
    { input: undefined, description: 'undefined' },
    { input: {}, description: 'plain object' },
    { input: [], description: 'empty array' },
    { input: function () {}, description: 'function' },
    { input: NaN, description: 'NaN' },
    { input: Infinity, description: 'Infinity' }
  ];

  // -------------------------------------------------------------------------
  // Individual focused tests
  // -------------------------------------------------------------------------
  it('should return a 4‑byte string for a typical positive integer', function () {
    const i = 0x12345678;
    const result = node_forge.util.int32ToBytes(i);
    const bytes = strToBytes(result);
    assert.strictEqual(result.length, 4, 'result length should be 4');
    assert.deepStrictEqual(bytes, [0x12, 0x34, 0x56, 0x78]);
  });

  it('should correctly encode zero', function () {
    const result = node_forge.util.int32ToBytes(0);
    const bytes = strToBytes(result);
    assert.deepStrictEqual(bytes, [0x00, 0x00, 0x00, 0x00]);
  });

  it('should correctly encode the maximum unsigned 32‑bit value', function () {
    const max = 0xFFFFFFFF;
    const result = node_forge.util.int32ToBytes(max);
    const bytes = strToBytes(result);
    assert.deepStrictEqual(bytes, [0xFF, 0xFF, 0xFF, 0xFF]);
  });

  it('should correctly encode a negative 32‑bit integer (two’s complement)', function () {
    const neg = -1; // two’s complement => 0xFFFFFFFF
    const result = node_forge.util.int32ToBytes(neg);
    const bytes = strToBytes(result);
    assert.deepStrictEqual(bytes, [0xFF, 0xFF, 0xFF, 0xFF]);
  });

  it('should handle mixed sign values correctly', function () {
    const cases = [
      { val: 0x7FFFFFFF, expected: [0x7F, 0xFF, 0xFF, 0xFF] }, // max positive
      { val: -0x80000000, expected: [0x80, 0x00, 0x00, 0x00] }, // min negative
      { val: 0x00FF00FF, expected: [0x00, 0xFF, 0x00, 0xFF] },
    ];

    cases.forEach(({ val, expected }) => {
      const result = node_forge.util.int32ToBytes(val);
      const bytes = strToBytes(result);
      assert.deepStrictEqual(
        bytes,
        expected,
        `int32ToBytes(${val}) should produce ${expected.map(b => b.toString(16))}`
      );
    });
  });

  it('should correctly encode a variety of numeric inputs', function () {
    normalCases.forEach(({ input, expected, description }) => {
      const result = node_forge.util.int32ToBytes(input);
      // Direct string comparison – the expected value is a binary string.
      assert.strictEqual(
        result,
        expected,
        `${description} – expected ${JSON.stringify(expected)} but got ${JSON.stringify(result)}`
      );

      // Optional sanity check: the result must be exactly 4 bytes.
      assert.strictEqual(result.length, 4, 'result length should be 4');
      // Verify the byte values using the helper (helps debugging if a test fails).
      const bytes = strToBytes(result);
      const expBytes = strToBytes(expected);
      assert.deepStrictEqual(bytes, expBytes);
    });
  });

  // NOTE: node‑forge's int32ToBytes coerces non‑numeric values to 0 rather than
  // throwing. Therefore we verify that it still returns a 4‑byte string.
  it('should coerce non‑numeric inputs to a 4‑byte string (value 0)', function () {
    nonNumericCases.forEach(({ input, description }) => {
      const result = node_forge.util.int32ToBytes(input);
      assert.strictEqual(
        typeof result,
        'string',
        `${description} should return a string`
      );
      assert.strictEqual(
        result.length,
        4,
        `${description} should return a 4‑byte string`
      );
      // All coerced values become 0, which yields four 0x00 bytes.
      const bytes = strToBytes(result);
      assert.deepStrictEqual(
        bytes,
        [0x00, 0x00, 0x00, 0x00],
        `${description} should be encoded as four zero bytes`
      );
    });
  });
});
