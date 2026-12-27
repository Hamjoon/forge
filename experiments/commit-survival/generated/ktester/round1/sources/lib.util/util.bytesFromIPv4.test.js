const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesFromIPv4', function () {
  // No special setup/teardown needed for these pure‑function tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  /**
   * Helper to convert the binary‑encoded string returned by
   * `bytesFromIPv4` into an array of numeric byte values.
   */
  function toByteArray(str) {
    return Array.from(str).map(ch => ch.charCodeAt(0));
  }

  it('should convert a typical IPv4 address to 4 bytes', function () {
    const ip = '127.0.0.1';
    const bytes = node_forge.util.bytesFromIPv4(ip);
    assert.ok(bytes, 'Result should not be null');
    assert.strictEqual(bytes.length, 4, 'Result should be 4 bytes long');
    assert.deepStrictEqual(toByteArray(bytes), [127, 0, 0, 1]);
  });

  it('should handle addresses with high octet values', function () {
    const ip = '192.168.1.255';
    const bytes = node_forge.util.bytesFromIPv4(ip);
    assert.ok(bytes);
    assert.strictEqual(bytes.length, 4);
    assert.deepStrictEqual(toByteArray(bytes), [192, 168, 1, 255]);
  });

  it('should accept octets with leading zeros', function () {
    const ip = '001.002.003.004';
    const bytes = node_forge.util.bytesFromIPv4(ip);
    assert.ok(bytes);
    assert.deepStrictEqual(toByteArray(bytes), [1, 2, 3, 4]);
  });

  it('should return null for an address with too few octets', function () {
    const ip = '10.0.1';
    const result = node_forge.util.bytesFromIPv4(ip);
    assert.strictEqual(result, null);
  });

  it('should return null for an address with too many octets', function () {
    const ip = '10.0.0.1.5';
    const result = node_forge.util.bytesFromIPv4(ip);
    assert.strictEqual(result, null);
  });

  it('should return null when any octet is not a number', function () {
    const ip = '192.abc.0.1';
    const result = node_forge.util.bytesFromIPv4(ip);
    assert.strictEqual(result, null);
  });

  it('should return null for an empty string', function () {
    const result = node_forge.util.bytesFromIPv4('');
    assert.strictEqual(result, null);
  });
});
