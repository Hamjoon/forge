const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.certificateExtensionToAsn1', function () {
  let asn1, oids, pki;

  // -------------------------------------------------------------------------
  // Global setup – grab shortcuts from the library once for all tests.
  // -------------------------------------------------------------------------
  before(function () {
    // The forge library attaches helpers under the root object.
    asn1 = node_forge.asn1;
    oids = node_forge.pki.oids;
    pki = node_forge.pki;
  });

  // -------------------------------------------------------------------------
  // Helper: create a BITSTRING ASN.1 node that represents a keyUsage with the
  // digitalSignature flag set.  This mirrors the internal representation used
  // by _fillMissingExtensionFields for the “keyUsage” extension.
  // -------------------------------------------------------------------------
  function createKeyUsageBitString() {
    // Unused bits = 0, then a single byte where the highest bit (0x80) marks
    // digitalSignature = true.
    const value = String.fromCharCode(0) + String.fromCharCode(0x80);
    return asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      value
    );
  }

  // -------------------------------------------------------------------------
  // Test 1 – a non‑critical extension with a plain string value.
  // The function should place that string directly into the OCTETSTRING.
  // -------------------------------------------------------------------------
  it('should encode a simple string value correctly (non‑critical)', function () {
    const raw = 'testbytes';
    const ext = {
      id: oids.subjectKeyIdentifier, // known OID
      critical: false,
      value: raw
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);

    // The outermost node must be a SEQUENCE.
    assert.strictEqual(asn1Ext.type, asn1.Type.SEQUENCE);
    // When critical is false the BOOLEAN is omitted → only OID + OCTETSTRING.
    assert.strictEqual(asn1Ext.value.length, 2);

    // 1️⃣ OID node
    const oidNode = asn1Ext.value[0];
    assert.strictEqual(oidNode.type, asn1.Type.OID);
    assert.strictEqual(asn1.oidToDer(ext.id).getBytes(), oidNode.value);

    // 2️⃣ OCTETSTRING node (the second child)
    const octetNode = asn1Ext.value[1];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(octetNode.value, raw);
  });

  // -------------------------------------------------------------------------
  // Test 2 – a critical extension; the BOOLEAN should be present and set to
  // TRUE (0xFF).  The value is still a plain string.
  // -------------------------------------------------------------------------
  it('should include a BOOLEAN when critical is true', function () {
    const raw = 'critical!';
    const ext = {
      id: oids.nsCertType,
      critical: true,
      value: raw
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);

    // Expect three children: OID, BOOLEAN, OCTETSTRING.
    assert.strictEqual(asn1Ext.value.length, 3);

    const booleanNode = asn1Ext.value[1];
    assert.strictEqual(booleanNode.type, asn1.Type.BOOLEAN);
    // TRUE is encoded as 0xFF.
    assert.strictEqual(booleanNode.value.charCodeAt(0), 0xFF);

    const octetNode = asn1Ext.value[2];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(octetNode.value, raw);
  });

  // -------------------------------------------------------------------------
  // Test 3 – when the extension value is an ASN.1 object (e.g., a BITSTRING
  // for keyUsage), the function must DER‑encode that object and store the
  // bytes inside an OCTETSTRING.
  // -------------------------------------------------------------------------
  it('should DER‑encode ASN.1 value objects correctly', function () {
    const bitString = createKeyUsageBitString();
    const ext = {
      id: oids.keyUsage,
      critical: true,
      value: bitString // note: not a string
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);

    // Verify structure: OID, BOOLEAN, OCTETSTRING.
    assert.strictEqual(asn1Ext.value.length, 3);
    const octetNode = asn1Ext.value[2];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);

    // The OCTETSTRING's value must equal the DER encoding of the BITSTRING.
    const expectedDer = asn1.toDer(bitString).getBytes();
    assert.strictEqual(octetNode.value, expectedDer);
  });

  // -------------------------------------------------------------------------
  // Test 4 – round‑trip: encode an extension, then decode the OCTETSTRING
  // back to ASN.1 and ensure it matches the original object.
  // -------------------------------------------------------------------------
  it('round‑trips a BITSTRING extension via DER encoding/decoding', function () {
    const bitString = createKeyUsageBitString();
    const ext = {
      id: oids.keyUsage,
      critical: false,
      value: bitString
    };

    const asn1Ext = pki.certificateExtensionToAsn1(ext);
    // With critical === false we have only two children: OID and OCTETSTRING.
    const octetNode = asn1Ext.value[1];

    // Decode the OCTETSTRING back to an ASN.1 node.
    const decoded = asn1.fromDer(octetNode.value);
    // The decoded node should be identical to the original BITSTRING.
    assert.strictEqual(decoded.type, asn1.Type.BITSTRING);
    assert.strictEqual(decoded.value, bitString.value);
  });

  // -------------------------------------------------------------------------
  // Edge‑case testing – ensure the function throws (or not) as expected.
  // -------------------------------------------------------------------------
  it('behaves correctly for error and non‑error edge cases', function () {
    const cases = [
      {
        // Missing 'id' property – asn1.oidToDer should throw because the OID is undefined.
        ext: { critical: true, value: 'ABCD' },
        shouldThrow: true,
        description: "Missing 'id' property"
      },
      {
        // Invalid OID format – node‑forge does **not** validate the format strictly,
        // so no exception is thrown; the OID bytes are still generated.
        ext: { id: '1.2.3.invalid', critical: false, value: 'ABCD' },
        shouldThrow: false,
        description: 'Invalid OID format'
      },
      {
        // Missing 'value' property – ext.value is undefined, so asn1.toDer(undefined) throws.
        ext: { id: '1.2.840.113549.1.9.15', critical: false },
        shouldThrow: true,
        description: "Missing 'value' property"
      },
      {
        // Invalid 'value' type – ext.value is a number, not a string nor an ASN.1 object,
        // causing asn1.toDer to throw.
        ext: { id: '1.2.840.113549.1.9.15', critical: false, value: 12345 },
        shouldThrow: true,
        description: "Invalid 'value' type"
      },
      {
        // Valid extension with string value and critical flag – should convert without throwing.
        ext: { id: '1.2.840.113549.1.9.15', critical: true, value: 'ABCD' },
        shouldThrow: false,
        description: 'Valid extension (no exception expected)'
      }
    ];

    cases.forEach(({ ext, shouldThrow, description }) => {
      if (shouldThrow) {
        assert.throws(() => {
          pki.certificateExtensionToAsn1(ext);
        }, Error, `Expected error for case: ${description}`);
      } else {
        assert.doesNotThrow(() => {
          pki.certificateExtensionToAsn1(ext);
        }, `Did not expect error for case: ${description}`);
      }
    });
  });
});
