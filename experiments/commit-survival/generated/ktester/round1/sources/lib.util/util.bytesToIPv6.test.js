const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesToIPv6', function () {
  // No special setup/teardown is required for these pure‑function tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  /**
   * Helper to convert a hex string to the binary‑encoded byte string used by
   * node‑forge utilities.
   */
  function hexToBytes(hex) {
    return node_forge.util.hexToBytes(hex);
  }

  it('should return "::" for an all‑zero address', function () {
    const zeroBytes = hexToBytes('00000000000000000000000000000000');
    const result = node_forge.util.bytesToIPv6(zeroBytes);
    assert.strictEqual(result, '::');
  });

  it('should correctly format a typical IPv6 address with compression', function () {
    // 2001:0db8:85a3:0000:0000:8a2e:0370:7334
    const bytes = hexToBytes('20010db885a3000000008a2e03707334');
    const result = node_forge.util.bytesToIPv6(bytes);
    // Expected canonical form: leading zeros removed, longest zero run compressed
    assert.strictEqual(result, '2001:db8:85a3::8a2e:370:7334');
  });

  it('should compress a leading zero run correctly (e.g., ::1)', function () {
    // 15 zero bytes followed by 0x01
    const bytes = hexToBytes('00000000000000000000000000000001');
    const result = node_forge.util.bytesToIPv6(bytes);
    assert.strictEqual(result, '::1');
  });

  it('should compress the longest zero run when there are multiple runs', function () {
    // 2001:0:0:1:0:0:0:1  -> longest zero run is the three zeros in the middle
    // Hex representation: 2001 0000 0000 0001 0000 0000 0000 0001
    const bytes = hexToBytes('20010000000000010000000000000001');
    const result = node_forge.util.bytesToIPv6(bytes);
    // Expected: 2001:0:0:1::1
    assert.strictEqual(result, '2001:0:0:1::1');
  });

  it('should return null for an invalid byte length (not 16)', function () {
    const shortBytes = hexToBytes('00112233'); // only 4 bytes
    const result = node_forge.util.bytesToIPv6(shortBytes);
    assert.strictEqual(result, null);
  });

  // Removed stray placeholder test that referenced undefined variables.
});
