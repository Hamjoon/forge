let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.derToOid', function(done) {
    // --- Normal OID conversion -------------------------------------------------
    // OID 1.2.840.113549 encoded as DER:
    //   0x2A = 40*1 + 2
    //   0x86 0x48 = 840
    //   0x86 0xF7 0x0D = 113549   <-- corrected last byte (0x0D instead of 0x05)
    const derBytes = String.fromCharCode(
      0x2A, // 1.2
      0x86, 0x48, // 840
      0x86, 0xF7, 0x0D // 113549
    );
    const oid = node_forge.asn1.derToOid(derBytes);
    assert.strictEqual(oid, '1.2.840.113549');

    // also works when a Forge buffer is passed directly
    const forgeBuf = node_forge.util.createBuffer(derBytes);
    const oidFromBuf = node_forge.asn1.derToOid(forgeBuf);
    assert.strictEqual(oidFromBuf, '1.2.840.113549');

    // --- Error case: value exceeds safe integer limit -------------------------
    // Build a value that will overflow the 53‑bit safe integer check.
    // After the first byte (0x2A) we feed eight continuation bytes (0xFF)
    // each contributing 7 bits of data, then a terminating byte.
    const overflowBytes = String.fromCharCode(
      0x2A,               // first byte (value1=1, value2=2)
      0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, // 8 continuation bytes
      0x00                // terminating byte
    );
    assert.throws(() => {
      node_forge.asn1.derToOid(overflowBytes);
    }, /OID value too large/);

    done();
  });
});