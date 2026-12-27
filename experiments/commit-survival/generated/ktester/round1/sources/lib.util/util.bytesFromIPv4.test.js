const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesFromIPv4', function () {
  // No special setup/teardown is required for these tests,
  // but the hooks are kept for consistency with the template.
  before(function () {
    // runs once before the first test in this block
  });

  beforeEach(function () {
    // runs before each test in this block
  });

  afterEach(function () {
    // runs after each test in this block
  });

  after(function () {
    // runs once after the last test in this block
  });

  /**
   * Helper that converts the binary‑encoded string returned by
   * `bytesFromIPv4` into an array of byte values (0‑255 or the raw
   * code point values when out‑of‑range values are used).
   */
  function toByteArray(str) {
    if (typeof str !== 'string') return null;
    return Array.from(str).map(ch => ch.charCodeAt(0));
  }

  it('should convert a standard IPv4 address to 4 bytes', function () {
    const ip = '127.0.0.1';
    const bytes = node_forge.util.bytesFromIPv4(ip);
    const arr = toByteArray(bytes);
    assert.deepStrictEqual(arr, [127, 0, 0, 1]);
    assert.strictEqual(bytes.length, 4);
  });

  it('should handle typical private‑network IPv4 addresses', function () {
    const ip = '192.168.1.255';
    const bytes = node_forge.util.bytesFromIPv4(ip);
    const arr = toByteArray(bytes);
    assert.deepStrictEqual(arr, [192, 168, 1, 255]);
    assert.strictEqual(bytes.length, 4);
  });

  it('should correctly parse octets with leading zeros', function () {
    const ip = '001.002.003.004';
    const bytes = node_forge.util.bytesFromIPv4(ip);
    const arr = toByteArray(bytes);
    // parseInt ignores leading zeros, so the numeric values are the same.
    assert.deepStrictEqual(arr, [1, 2, 3, 4]);
    assert.strictEqual(bytes.length, 4);
  });

  it('should return null when the address does not contain exactly four octets', function () {
    const tooFew = '10.0.1';
    const tooMany = '10.0.1.2.3';
    assert.strictEqual(node_forge.util.bytesFromIPv4(tooFew), null);
    assert.strictEqual(node_forge.util.bytesFromIPv4(tooMany), null);
  });

  it('should return null when any octet is not a number', function () {
    const ip = 'a.b.c.d';
    assert.strictEqual(node_forge.util.bytesFromIPv4(ip), null);
  });

  it('should accept octet values outside the 0‑255 range (no range check in implementation)', function () {
    const ip = '256.300.-1.500';
    const bytes = node_forge.util.bytesFromIPv4(ip);
    const arr = toByteArray(bytes);
    // The implementation uses parseInt and then puts the raw number into a byte.
    // String.fromCharCode will produce the corresponding Unicode code point.
    // For -1 this becomes 65535 (0xFFFF).
    assert.deepStrictEqual(arr, [256, 300, 65535, 500]);
    assert.strictEqual(bytes.length, 4);
  });

  // Helper to build the expected binary string from octet numbers.
  function makeBytes(...octets) {
    return String.fromCharCode(...octets);
  }

  // Test cases for the generic specification test.
  const cases = [
    {
      ip: '127.0.0.1',
      expected: makeBytes(127, 0, 0, 1),
      description: 'standard address'
    },
    {
      ip: '192.168.1.255',
      expected: makeBytes(192, 168, 1, 255),
      description: 'private‑network address'
    },
    {
      ip: '001.002.003.004',
      expected: makeBytes(1, 2, 3, 4),
      description: 'leading zeros'
    },
    {
      ip: '10.0.1',
      expected: null,
      description: 'too few octets'
    },
    {
      ip: '10.0.1.2.3',
      expected: null,
      description: 'too many octets'
    },
    {
      ip: 'a.b.c.d',
      expected: null,
      description: 'non‑numeric octets'
    },
    {
      ip: '256.300.-1.500',
      expected: makeBytes(256, 300, -1, 500),
      description: 'out‑of‑range values'
    }
  ];

  it('should behave according to the specification for various inputs', function () {
    cases.forEach(({ ip, expected, description }) => {
      const result = node_forge.util.bytesFromIPv4(ip);

      if (expected === null) {
        // When the function cannot parse the address it must return null.
        assert.strictEqual(
          result,
          null,
          `Expected null for input "${ip}" – ${description}`
        );
      } else {
        // Expected is a binary string; compare directly and also verify length.
        assert.strictEqual(
          result,
          expected,
          `Binary string mismatch for input "${ip}" – ${description}`
        );

        // Ensure we always get exactly 4 bytes for a valid IPv4 address.
        assert.strictEqual(
          result.length,
          4,
          `Expected 4‑byte result length for input "${ip}" – ${description}`
        );

        // Additional sanity check: convert to an array of byte values.
        const byteArray = toByteArray(result);
        const expectedArray = toByteArray(expected);
        assert.deepStrictEqual(
          byteArray,
          expectedArray,
          `Byte array mismatch for input "${ip}" – ${description}`
        );
      }
    });
  });
});
