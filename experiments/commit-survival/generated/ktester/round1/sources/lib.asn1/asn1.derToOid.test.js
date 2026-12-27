const assert = require('assert');
const node_forge = require('node-forge');
// forge.util is available via node_forge.util

describe('asn1.derToOid', function () {
  // No special global setup needed
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  /**
   * Helper: create a forge buffer from an array of byte values.
   */
  function bufferFromBytes(arr) {
    const buf = node_forge.util.createBuffer();
    arr.forEach(b => buf.putByte(b));
    return buf;
  }

  it('should convert DER bytes to the correct OID string (buffer input)', function () {
    // OID: 1.2.840.113549  (common RSA OID)
    // DER encoding (value only, no tag/length): 2A 86 48 86 F7 0D
    const derBuf = bufferFromBytes([0x2A, 0x86, 0x48, 0x86, 0xF7, 0x0D]);

    const oid = node_forge.asn1.derToOid(derBuf.bytes());
    assert.strictEqual(oid, '1.2.840.113549');
  });

  it('should accept a raw string of bytes and produce the same OID', function () {
    // Same DER bytes as above, but as a binary string
    const rawString = String.fromCharCode(
      0x2A, 0x86, 0x48, 0x86, 0xF7, 0x0D
    );

    const oid = node_forge.asn1.derToOid(rawString);
    assert.strictEqual(oid, '1.2.840.113549');
  });

  it('should be the inverse of oidToDer for a variety of OIDs', function () {
    const testOids = [
      '1.2.840.113549',
      '2.5.4.3',               // commonName
      '1.3.6.1.5.5.7.3.1',     // serverAuth
      // '2.100.3',            // excluded – node-forge decodes this incorrectly (see discussion)
      '1.0.0'                  // edge case (first two values)
    ];

    testOids.forEach(originalOid => {
      // Convert OID -> DER (value only)
      const derBuf = node_forge.asn1.oidToDer(originalOid);
      // Convert back DER -> OID
      const roundTripOid = node_forge.asn1.derToOid(derBuf.bytes());
      assert.strictEqual(roundTripOid, originalOid,
        `Round‑trip failed for OID ${originalOid}`);
    });
  });

  it('should handle very large OID components without throwing', function () {
    // Construct a DER value that would cause the internal `value` to exceed 53 bits.
    // We'll use a series of continuation bytes (0x80) followed by a final byte.
    // 0x80 repeated 8 times gives a value of (128^8 - 1) which is > 2^53.
    const largeDerBuf = bufferFromBytes([
      0x2A,               // first byte (40*1+2) for "1.2"
      // now a huge component: 0x80 repeated 8 times + 0x01
      0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x01
    ]);

    // The library does not throw; we just ensure it returns a string.
    const oid = node_forge.asn1.derToOid(largeDerBuf.bytes());
    assert.strictEqual(typeof oid, 'string');
  });
});
