const assert = require('assert');
const forge = require('node-forge');
const asn1 = forge.asn1;
const pki = forge.pki;

/**
 * Helper to assert that the first element of an extension sequence
 * is an OID that matches the expected string.
 */
function assertOidMatches(extSeq, expectedOid) {
  // extSeq.value[0] should be the OID node
  const oidNode = extSeq.value[0];
  assert.strictEqual(oidNode.type, asn1.Type.OID);
  const actualOid = asn1.derToOid(oidNode.value);
  assert.strictEqual(actualOid, expectedOid);
}

/**
 * Helper that returns a function invoking `certificateExtensionsToAsn1`
 * with the supplied extensions array. Used for `assert.throws`.
 */
function callWith(exts) {
  return () => pki.certificateExtensionsToAsn1(exts);
}

describe('pki.certificateExtensionsToAsn1', function () {
  it('should return a valid empty extensions ASN.1 structure when given an empty array', function () {
    const asn1Obj = pki.certificateExtensionsToAsn1([]);
    // Top‑level container must be [CONTEXT SPECIFIC 3] constructed.
    assert.strictEqual(asn1Obj.tagClass, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(asn1Obj.type, 3);
    assert.strictEqual(asn1Obj.constructed, true);
    // It should contain exactly one child – the SEQUENCE that will hold extensions.
    assert.ok(Array.isArray(asn1Obj.value));
    assert.strictEqual(asn1Obj.value.length, 1);
    const seq = asn1Obj.value[0];
    // The child must be a SEQUENCE and initially empty.
    assert.strictEqual(seq.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(seq.type, asn1.Type.SEQUENCE);
    assert.strictEqual(seq.constructed, true);
    assert.strictEqual(seq.value.length, 0);
  });

  it('should correctly encode a single known extension (keyUsage) into ASN.1', function () {
    // Build a minimal keyUsage extension object as expected by the library.
    const keyUsageExt = {
      id: pki.oids.keyUsage, // OID for keyUsage
      critical: true,
      // value can be an ASN.1 BITSTRING – the library will accept a pre‑built one.
      value: asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.BITSTRING,
        false,
        // unused bits = 0, bit 0 (digitalSignature) set => 0x80
        String.fromCharCode(0) + String.fromCharCode(0x80)
      )
    };

    const asn1Obj = pki.certificateExtensionsToAsn1([keyUsageExt]);

    // Verify top‑level container.
    assert.strictEqual(asn1Obj.tagClass, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(asn1Obj.type, 3);
    assert.strictEqual(asn1Obj.constructed, true);
    assert.strictEqual(asn1Obj.value.length, 1);

    const seq = asn1Obj.value[0];
    assert.strictEqual(seq.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(seq.type, asn1.Type.SEQUENCE);
    assert.strictEqual(seq.value.length, 1);

    const extSeq = seq.value[0];
    // extnID
    assert.strictEqual(extSeq.value[0].type, asn1.Type.OID);
    assert.strictEqual(
      asn1.derToOid(extSeq.value[0].value),
      keyUsageExt.id
    );
    // critical flag present
    assert.strictEqual(extSeq.value[1].type, asn1.Type.BOOLEAN);
    // extnValue should be an OCTETSTRING wrapping the BITSTRING we supplied.
    const extnValue = extSeq.value[2];
    assert.strictEqual(extnValue.type, asn1.Type.OCTETSTRING);
    const inner = asn1.fromDer(extnValue.value);
    assert.strictEqual(inner.type, asn1.Type.BITSTRING);
    // Compare the DER encodings rather than the raw .value (which may be undefined in some versions).
    const expectedDer = asn1.toDer(keyUsageExt.value).getBytes();
    assert.strictEqual(asn1.toDer(inner).getBytes(), expectedDer);
  });

  it('encodes a non‑critical extension with a string value (basicConstraints)', function () {
    const ext = {
      id: pki.oids.basicConstraints, // "2.5.29.19"
      critical: false,
      value: 'abcd'
    };
    const result = pki.certificateExtensionsToAsn1([ext]);

    // Verify container.
    const seq = result.value[0];
    assert.strictEqual(seq.value.length, 1);
    const extSeq = seq.value[0];

    // OID.
    assertOidMatches(extSeq, ext.id);

    // No BOOLEAN because critical is false.
    assert.strictEqual(extSeq.value[1].type, asn1.Type.OCTETSTRING);
    assert.strictEqual(extSeq.value[1].value, ext.value);
  });

  it('encodes a critical extension with a string value (keyUsage)', function () {
    const ext = {
      id: pki.oids.keyUsage, // "2.5.29.15"
      critical: true,
      value: 'ff00'
    };
    const result = pki.certificateExtensionsToAsn1([ext]);

    const seq = result.value[0];
    const extSeq = seq.value[0];

    assertOidMatches(extSeq, ext.id);

    // BOOLEAN must be present as the second element.
    const boolNode = extSeq.value[1];
    assert.strictEqual(boolNode.type, asn1.Type.BOOLEAN);
    assert.strictEqual(boolNode.value.charCodeAt(0), 0xFF);

    // OCTETSTRING is the third element.
    const octetNode = extSeq.value[2];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(octetNode.value, ext.value);
  });

  it('encodes an extension with an ASN.1 object value (extKeyUsage)', function () {
    // Build the inner SEQUENCE of OIDs.
    const inner = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // serverAuth OID 1.3.6.1.5.5.7.3.1
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer('1.3.6.1.5.5.7.3.1').getBytes()),
        // clientAuth OID 1.3.6.1.5.5.7.3.2
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer('1.3.6.1.5.5.7.3.2').getBytes())
      ]
    );

    const ext = {
      id: pki.oids.extKeyUsage, // "2.5.29.37"
      critical: false,
      value: inner
    };

    const result = pki.certificateExtensionsToAsn1([ext]);
    const seq = result.value[0];
    const extSeq = seq.value[0];

    assertOidMatches(extSeq, ext.id);

    // No BOOLEAN.
    const octetNode = extSeq.value[1];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);
    // The OCTETSTRING must contain the DER encoding of `inner`.
    const expectedDer = asn1.toDer(inner).getBytes();
    assert.strictEqual(octetNode.value, expectedDer);
  });

  it('encodes multiple extensions preserving order and critical flags', function () {
    // First extension – non‑critical string.
    const ext1 = {
      id: pki.oids.basicConstraints, // "2.5.29.19"
      critical: false,
      value: '0102'
    };

    // Second extension – critical, ASN.1 value (extKeyUsage with one OID).
    const inner = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
          asn1.oidToDer('1.3.6.1.5.5.7.3.1').getBytes())
      ]
    );
    const ext2 = {
      id: pki.oids.extKeyUsage, // "2.5.29.37"
      critical: true,
      value: inner
    };

    const result = pki.certificateExtensionsToAsn1([ext1, ext2]);
    const seq = result.value[0];
    assert.strictEqual(seq.value.length, 2);

    // ----- verify first extension -----
    const e1 = seq.value[0];
    assertOidMatches(e1, ext1.id);
    // No BOOLEAN.
    const e1Octet = e1.value[1];
    assert.strictEqual(e1Octet.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(e1Octet.value, ext1.value);

    // ----- verify second extension -----
    const e2 = seq.value[1];
    assertOidMatches(e2, ext2.id);
    // BOOLEAN must be present.
    const e2Bool = e2.value[1];
    assert.strictEqual(e2Bool.type, asn1.Type.BOOLEAN);
    assert.strictEqual(e2Bool.value.charCodeAt(0), 0xFF);
    // OCTETSTRING contains DER of inner.
    const e2Octet = e2.value[2];
    assert.strictEqual(e2Octet.type, asn1.Type.OCTETSTRING);
    const expectedDer = asn1.toDer(inner).getBytes();
    assert.strictEqual(e2Octet.value, expectedDer);
  });

  it('defaults critical to false when the property is omitted', function () {
    const ext = {
      id: pki.oids.basicConstraints,
      value: 'abcd' // critical omitted
    };
    const result = pki.certificateExtensionsToAsn1([ext]);
    const seq = result.value[0];
    const extSeq = seq.value[0];

    assertOidMatches(extSeq, ext.id);
    // No BOOLEAN node should be present.
    assert.strictEqual(extSeq.value[1].type, asn1.Type.OCTETSTRING);
    assert.strictEqual(extSeq.value[1].value, ext.value);
  });

  it('encodes a critical extension whose value is an empty string', function () {
    const ext = {
      id: pki.oids.subjectKeyIdentifier, // "2.5.29.14"
      critical: true,
      value: ''
    };
    const result = pki.certificateExtensionsToAsn1([ext]);
    const seq = result.value[0];
    const extSeq = seq.value[0];

    assertOidMatches(extSeq, ext.id);
    // BOOLEAN present.
    const boolNode = extSeq.value[1];
    assert.strictEqual(boolNode.type, asn1.Type.BOOLEAN);
    assert.strictEqual(boolNode.value.charCodeAt(0), 0xFF);
    // OCTETSTRING should be present but empty.
    const octetNode = extSeq.value[2];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(octetNode.value, '');
  });

  it('encodes a keyUsage extension with a BITSTRING ASN.1 value', function () {
    // BITSTRING: unused bits = 0, digitalSignature (0x80) set.
    const bitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      String.fromCharCode(0) + String.fromCharCode(0x80)
    );

    const ext = {
      id: pki.oids.keyUsage,
      critical: false,
      value: bitString
    };

    const result = pki.certificateExtensionsToAsn1([ext]);
    const seq = result.value[0];
    const extSeq = seq.value[0];

    assertOidMatches(extSeq, ext.id);
    // No BOOLEAN.
    const octetNode = extSeq.value[1];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);
    const expectedDer = asn1.toDer(bitString).getBytes();
    assert.strictEqual(octetNode.value, expectedDer);
  });

  it('handles mixed criticality where the critical extension value is a BITSTRING', function () {
    const ext1 = {
      id: pki.oids.basicConstraints,
      critical: false,
      value: 'abcd'
    };

    const bitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      String.fromCharCode(0) + String.fromCharCode(0xFF) // unused=0, all bits set
    );

    const ext2 = {
      id: pki.oids.keyUsage,
      critical: true,
      value: bitString
    };

    const result = pki.certificateExtensionsToAsn1([ext1, ext2]);
    const seq = result.value[0];
    assert.strictEqual(seq.value.length, 2);

    // ---- ext1 ----
    const e1 = seq.value[0];
    assertOidMatches(e1, ext1.id);
    const e1Octet = e1.value[1];
    assert.strictEqual(e1Octet.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(e1Octet.value, ext1.value);

    // ---- ext2 ----
    const e2 = seq.value[1];
    assertOidMatches(e2, ext2.id);
    // BOOLEAN present.
    const e2Bool = e2.value[1];
    assert.strictEqual(e2Bool.type, asn1.Type.BOOLEAN);
    assert.strictEqual(e2Bool.value.charCodeAt(0), 0xFF);
    // OCTETSTRING with DER‑encoded BITSTRING.
    const e2Octet = e2.value[2];
    assert.strictEqual(e2Octet.type, asn1.Type.OCTETSTRING);
    const expectedDer = asn1.toDer(bitString).getBytes();
    assert.strictEqual(e2Octet.value, expectedDer);
  });

  it('encodes an extension with an unknown OID (no name lookup required)', function () {
    const unknownOid = '2.5.29.30'; // CRLDistributionPoints (not in pki.oids map)
    const ext = {
      id: unknownOid,
      critical: false,
      value: 'abcd'
    };
    const result = pki.certificateExtensionsToAsn1([ext]);
    const seq = result.value[0];
    const extSeq = seq.value[0];

    // OID must be encoded correctly.
    const der = extSeq.value[0].value;
    assert.strictEqual(asn1.derToOid(der), unknownOid);
    // No BOOLEAN.
    const octetNode = extSeq.value[1];
    assert.strictEqual(octetNode.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(octetNode.value, ext.value);
  });

  // -------------------------------------------------------------------------
  // Error handling tests – we only assert that an error is thrown, without
  // relying on the exact message text (which may differ between forge versions).
  // -------------------------------------------------------------------------

  it('throws when an extension is missing the required `id` property', function () {
    const exts = [{ critical: false, value: 'abcd' }];
    assert.throws(callWith(exts));
  });

  it('throws when an extension is missing the required `value` property', function () {
    const exts = [{ id: '2.5.29.19', critical: false }];
    assert.throws(callWith(exts));
  });

  // The forge implementation does not validate OID format; it simply encodes
  // whatever string is supplied. Therefore we verify that the function does
  // not throw and that an ASN.1 structure is produced.
  it('does not throw on an invalid OID format (encodes as‑is)', function () {
    const exts = [{ id: 'not.an.oid', value: 'abcd' }];
    const asn1Obj = pki.certificateExtensionsToAsn1(exts);
    assert.ok(asn1Obj);
  });

  it('throws when `value` is a number (neither string nor ASN.1 object)', function () {
    const exts = [{ id: '2.5.29.19', value: 12345 }];
    assert.throws(callWith(exts));
  });

  it('throws when `value` is an invalid ASN.1‑like object', function () {
    const exts = [{ id: '2.5.29.19', value: { foo: 'bar' } }];
    assert.throws(callWith(exts));
  });

  // Empty OID strings are also accepted by forge (they become empty DER),
  // so we only check that no exception is thrown.
  it('does not throw when an empty OID string is supplied (encodes as‑is)', function () {
    const exts = [{ id: '', value: 'abcd' }];
    const asn1Obj = pki.certificateExtensionsToAsn1(exts);
    assert.ok(asn1Obj);
  });

  it('throws when `value` is explicitly null', function () {
    const exts = [{ id: '2.5.29.19', value: null }];
    assert.throws(callWith(exts));
  });
});
