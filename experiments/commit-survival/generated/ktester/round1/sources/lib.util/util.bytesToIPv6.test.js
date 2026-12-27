const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesToIPv6', function () {
  // No special setup/teardown needed for these pure‑function tests,
  // but the hooks are kept for consistency with the template.
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should convert a full IPv6 address to its canonical compressed form', function () {
    const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
    const expected = '2001:db8:85a3::8a2e:370:7334';

    const bytes = node_forge.util.bytesFromIPv6(ip);
    // bytesFromIPv6 returns a binary string (16 bytes)
    const result = node_forge.util.bytesToIPv6(bytes);

    assert.strictEqual(result, expected);
  });

  it('should compress the longest zero group correctly', function () {
    const ip = '2001:0:0:1:0:0:0:1';
    const expected = '2001:0:0:1::1';

    const bytes = node_forge.util.bytesFromIPv6(ip);
    const result = node_forge.util.bytesToIPv6(bytes);

    assert.strictEqual(result, expected);
  });

  it('should return null for input that is not 16 bytes long', function () {
    const ip = '2001:db8::1';
    const fullBytes = node_forge.util.bytesFromIPv6(ip);
    // Truncate to 15 bytes to simulate an invalid input
    const shortBytes = fullBytes.slice(0, 15);

    const result = node_forge.util.bytesToIPv6(shortBytes);
    assert.strictEqual(result, null);
  });

  it('should handle an address consisting entirely of zeros', function () {
    const ip = '::';
    const expected = '::';

    const bytes = node_forge.util.bytesFromIPv6(ip);
    const result = node_forge.util.bytesToIPv6(bytes);

    assert.strictEqual(result, expected);
  });
});
