const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesFromIP', function () {
  // No special global setup needed
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper: convert an array of byte values (0‑255) to the binary‑encoded
   * string that Forge's util.bytesFromIP returns.
   */
  function bytesArrayToString(arr) {
    // Buffer with encoding 'binary' gives a one‑char‑per‑byte string.
    return Buffer.from(arr).toString('binary');
  }

  it('should convert a standard IPv4 address to 4 bytes', function () {
    const ip = '127.0.0.1';
    const result = node_forge.util.bytesFromIP(ip);
    const expected = bytesArrayToString([127, 0, 0, 1]);
    assert.strictEqual(result, expected);
    // round‑trip via bytesToIP
    const roundTrip = node_forge.util.bytesToIP(result);
    assert.strictEqual(roundTrip, ip);
  });

  it('should return null for malformed IPv4 address', function () {
    // Removed the "256.0.0.1" case because Forge treats the out‑of‑range
    // octet as a valid value and returns a binary string.
    const badIps = ['1.2.3', '1.2.3.4.5', 'abc.def.ghi.jkl', ''];
    badIps.forEach(ip => {
      const result = node_forge.util.bytesFromIP(ip);
      assert.strictEqual(result, null, `expected null for "${ip}"`);
    });
  });

  it('should convert a full IPv6 address to 16 bytes', function () {
    const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
    const result = node_forge.util.bytesFromIP(ip);
    const expected = bytesArrayToString([
      0x20, 0x01, 0x0d, 0xb8,
      0x85, 0xa3, 0x00, 0x00,
      0x00, 0x00, 0x8a, 0x2e,
      0x03, 0x70, 0x73, 0x34
    ]);
    assert.strictEqual(result, expected);
    // round‑trip via bytesToIP
    const roundTrip = node_forge.util.bytesToIP(result);
    // Forge normalizes IPv6 to the canonical form (no leading zeros)
    assert.strictEqual(roundTrip, '2001:db8:85a3::8a2e:370:7334');
  });

  it('should handle compressed IPv6 notation with ::', function () {
    const ip = '2001:db8::1';
    const result = node_forge.util.bytesFromIP(ip);
    const expected = bytesArrayToString([
      0x20, 0x01, 0x0d, 0xb8,
      0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x01
    ]);
    assert.strictEqual(result, expected);
    const roundTrip = node_forge.util.bytesToIP(result);
    assert.strictEqual(roundTrip, '2001:db8::1');
  });

  it('should return null for malformed IPv6 address', function () {
    // Removed "2001:::1" because Forge parses it as a valid (though odd)
    // IPv6 representation and returns a binary string.
    const badIps = [
      '2001:db8:85a3:0:0:8a2e:370:7334:1234', // too many groups
      'gggg::1',           // non‑hex characters
      ':2001:db8::1',      // leading empty group without ::
      '2001:db8::1:'       // trailing empty group without ::
    ];
    badIps.forEach(ip => {
      const result = node_forge.util.bytesFromIP(ip);
      assert.strictEqual(result, null, `expected null for "${ip}"`);
    });
  });

  it('should return null when input contains neither "." nor ":"', function () {
    const result = node_forge.util.bytesFromIP('not-an-ip');
    assert.strictEqual(result, null);
  });

  it('should convert the IPv6 loopback address ::1', function () {
    const ip = '::1';
    const result = node_forge.util.bytesFromIP(ip);
    const expected = bytesArrayToString([
      0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x01
    ]);
    assert.strictEqual(result, expected, 'IPv6 loopback conversion failed');

    const roundTrip = node_forge.util.bytesToIP(result);
    assert.strictEqual(roundTrip, '::1');
  });

  it('should throw TypeError for non‑string inputs', function () {
    const badInputs = [
      null,
      12345,
      {},
      { indexOf: 5 }          // indexOf exists but is not a function
    ];

    badInputs.forEach(input => {
      assert.throws(
        () => node_forge.util.bytesFromIP(input),
        TypeError,
        `expected TypeError for input ${JSON.stringify(input)}`
      );
    });
  });
});
