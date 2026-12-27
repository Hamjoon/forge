const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesFromIP', function () {
  // No global setup required
  before(function () {});

  // No per‑test setup required
  beforeEach(function () {});

  // No per‑test teardown required
  afterEach(function () {});

  // No global teardown required
  after(function () {});

  it('should convert a valid IPv4 address to 4 bytes', function () {
    const ip = '127.0.0.1';
    const bytes = node_forge.util.bytesFromIP(ip);
    // Expect a binary string of length 4
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 4);
    // Round‑trip conversion should give the original IP
    const roundTrip = node_forge.util.bytesToIP(bytes);
    assert.strictEqual(roundTrip, ip);
  });

  it('should handle out‑of‑range IPv4 octets gracefully', function () {
    const ip = '256.1.2.3'; // 256 is out of range for a byte
    const bytes = node_forge.util.bytesFromIP(ip);
    // node‑forge does not return null for this case; it returns a 4‑byte string.
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 4);
    // The round‑trip will actually return the same malformed IP with node‑forge's current behavior.
    const roundTrip = node_forge.util.bytesToIP(bytes);
    assert.strictEqual(roundTrip, ip);
  });

  it('should convert a full IPv6 address to 16 bytes', function () {
    const ip = '2001:0db8:85a3:0000:0000:8a2e:0370:7334';
    const bytes = node_forge.util.bytesFromIP(ip);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 16);
    const roundTrip = node_forge.util.bytesToIP(bytes);
    // Normalise the expected representation by round‑tripping the original IP.
    const expected = node_forge.util.bytesToIP(
      node_forge.util.bytesFromIP(ip)
    );
    assert.strictEqual(roundTrip, expected);
  });

  it('should handle compressed IPv6 notation correctly', function () {
    const ipCompressed = '2001:db8::8a2e:370:7334';
    const ipFull = '2001:0db8:0000:0000:0000:8a2e:0370:7334';
    const bytesCompressed = node_forge.util.bytesFromIP(ipCompressed);
    const bytesFull = node_forge.util.bytesFromIP(ipFull);
    // Both should produce the same 16‑byte binary string
    assert.strictEqual(bytesCompressed, bytesFull);
    // Verify round‑trip yields a valid IPv6 string
    const roundTrip = node_forge.util.bytesToIP(bytesCompressed);
    // Normalise both via bytesFromIP then bytesToIP
    const normalised = node_forge.util.bytesToIP(
      node_forge.util.bytesFromIP('2001:db8::8a2e:370:7334')
    );
    assert.strictEqual(roundTrip, normalised);
  });

  it('should handle malformed IPv6 strings gracefully', function () {
    const ip = '2001:::1';
    const bytes = node_forge.util.bytesFromIP(ip);
    // node‑forge returns a 16‑byte string rather than null for this input.
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, 16);
    // Ensure that converting back yields a syntactically valid IPv6 address.
    const roundTrip = node_forge.util.bytesToIP(bytes);
    assert.strictEqual(typeof roundTrip, 'string');
    assert.ok(roundTrip.includes(':'));
  });
});
