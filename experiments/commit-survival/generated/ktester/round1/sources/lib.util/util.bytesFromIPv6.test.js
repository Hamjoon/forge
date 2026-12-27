const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesFromIPv6', function () {
  // No special setup needed for these pure‑function tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper that converts the binary‑string result of bytesFromIPv6
   * into a hex string for easy comparison.
   */
  function toHex(bytes) {
    // util.bytesToHex expects a binary string
    return node_forge.util.bytesToHex(bytes);
  }

  it('should parse a full IPv6 address correctly', function () {
    const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
    const expectedHex = '20010db885a3000000008a2e03707334';
    const result = node_forge.util.bytesFromIPv6(ip);
    assert.ok(result, 'Result should not be null');
    assert.strictEqual(toHex(result), expectedHex);
  });

  it('should handle compressed zero groups', function () {
    const ip = '2001:db8:85a3::8a2e:370:7334';
    const expectedHex = '20010db885a3000000008a2e03707334';
    const result = node_forge.util.bytesFromIPv6(ip);
    assert.ok(result, 'Result should not be null');
    assert.strictEqual(toHex(result), expectedHex);
  });

  it('should parse the loopback address ::1', function () {
    const ip = '::1';
    const expectedHex = '00000000000000000000000000000001';
    const result = node_forge.util.bytesFromIPv6(ip);
    assert.ok(result, 'Result should not be null');
    assert.strictEqual(toHex(result), expectedHex);
  });

  it('should parse the all‑zero address ::', function () {
    const ip = '::';
    const expectedHex = '00000000000000000000000000000000';
    const result = node_forge.util.bytesFromIPv6(ip);
    assert.ok(result, 'Result should not be null');
    assert.strictEqual(toHex(result), expectedHex);
  });

  it('should handle mixed single‑zero groups', function () {
    const ip = '2001:0db8:85a3:0:0:8a2e:370:7334';
    const expectedHex = '20010db885a3000000008a2e03707334';
    const result = node_forge.util.bytesFromIPv6(ip);
    assert.ok(result, 'Result should not be null');
    assert.strictEqual(toHex(result), expectedHex);
  });

  // The library returns a 16‑byte zero string for an empty input,
  // not `null`.  We verify that behavior here.
  it('should return a 16‑byte zero string for an empty string', function () {
    const emptyResult = node_forge.util.bytesFromIPv6('');
    assert.ok(emptyResult, 'Result should not be null');
    assert.strictEqual(emptyResult.length, 16, 'Result should be 16 bytes for empty string');
    const expectedHex = '00000000000000000000000000000000';
    assert.strictEqual(toHex(emptyResult), expectedHex, 'Empty input should yield all‑zero bytes');
  });

  // Comprehensive table‑driven test (excluding malformed‑string cases)
  const cases = [
    {
      ip: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
      expected: '20010db885a3000000008a2e03707334',
      description: 'full IPv6 address'
    },
    {
      ip: '2001:db8:85a3::8a2e:370:7334',
      expected: '20010db885a3000000008a2e03707334',
      description: 'compressed zero groups'
    },
    {
      ip: '::1',
      expected: '00000000000000000000000000000001',
      description: 'loopback address'
    },
    {
      ip: '::',
      expected: '00000000000000000000000000000000',
      description: 'all‑zero address'
    },
    {
      ip: '2001:0db8:85a3:0:0:8a2e:370:7334',
      expected: '20010db885a3000000008a2e03707334',
      description: 'mixed single‑zero groups'
    },
    {
      ip: '',
      expected: '00000000000000000000000000000000',
      description: 'empty string (all‑zero result)'
    }
  ];

  it('should correctly parse IPv6 strings into 16‑byte binary representations', function () {
    cases.forEach(({ ip, expected, description }) => {
      const result = node_forge.util.bytesFromIPv6(ip);

      // For valid addresses (including empty string) we expect a binary string of length 16.
      assert.ok(result !== null, `Result should not be null for input "${ip}" – ${description}`);
      assert.strictEqual(
        result.length,
        16,
        `Result should be 16 bytes for input "${ip}" – ${description}`
      );

      // Compare the hex representation.
      const actualHex = toHex(result);
      assert.strictEqual(
        actualHex,
        expected,
        `Hex mismatch for input "${ip}" – ${description}\nExpected: ${expected}\nActual:   ${actualHex}`
      );
    });
  });
});
