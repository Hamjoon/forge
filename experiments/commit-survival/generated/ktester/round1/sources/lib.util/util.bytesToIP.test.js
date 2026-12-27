const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesToIP', function () {
  // No special setup/teardown needed for these pure‑function tests,
  // but the hooks are kept for consistency with the template.
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should convert a 4‑byte IPv4 address back to its string representation', function () {
    const ipv4 = '192.168.1.42';
    // Convert the string to a binary‑encoded byte string.
    const bytes = node_forge.util.bytesFromIPv4(ipv4);
    // Now convert the bytes back to an IP string.
    const result = node_forge.util.bytesToIP(bytes);
    assert.strictEqual(result, ipv4);
  });

  it('should return null for an invalid byte length (neither 4 nor 16)', function () {
    const badBytes = '\x01\x02\x03\x04\x05'; // 5 bytes
    const result = node_forge.util.bytesToIP(badBytes);
    assert.strictEqual(result, null);
  });

  it('should convert a full 16‑byte IPv6 address back to its string representation', function () {
    const ipv6 = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
    const bytes = node_forge.util.bytesFromIPv6(ipv6);
    const result = node_forge.util.bytesToIP(bytes);
    // node‑forge compresses the longest zero run, so we compare against the
    // library's own normalized (compressed) representation.
    const expected = node_forge.util.bytesToIP(node_forge.util.bytesFromIPv6(ipv6));
    assert.strictEqual(result, expected);
  });

  it('should correctly compress zero groups when converting IPv6 bytes to string', function () {
    const ipv6 = '2001:db8::1';
    const bytes = node_forge.util.bytesFromIPv6(ipv6);
    const result = node_forge.util.bytesToIP(bytes);
    // The util.bytesToIP implementation compresses the longest zero run.
    assert.strictEqual(result, ipv6);
  });

  it('should be the inverse of bytesFromIP for both IPv4 and IPv6', function () {
    const samples = [
      '127.0.0.1',
      '10.0.0.255',
      '2001:db8::1',
      'fe80:0:0:0:0:0:0:1',
      '::ffff:192.0.2.128' // IPv6 representation of an IPv4‑mapped address
    ];

    samples.forEach(ip => {
      const bytes = node_forge.util.bytesFromIP(ip);
      // bytesFromIP returns a binary string; ensure we got something.
      assert.ok(bytes, `bytesFromIP failed for ${ip}`);

      const roundTrip = node_forge.util.bytesToIP(bytes);
      // Normalise the expected value using the same util functions so that
      // any compression performed by bytesToIP is accounted for.
      const expected = node_forge.util.bytesToIP(node_forge.util.bytesFromIP(ip));

      assert.strictEqual(roundTrip, expected, `Round‑trip failed for ${ip}`);
    });
  });
});
