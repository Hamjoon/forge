const assert = require('assert');
const node_forge = require('node-forge');

const forge = node_forge;

describe('pki.certificateExtensionsFromAsn1', function () {
  // Helper to build the ASN.1 structure that `certificateExtensionsFromAsn1`
  // expects:  [3] EXPLICIT constructed containing a SEQUENCE of extension SEQUENCEs.
  function buildExtensionsAsn1(extAsn1Array) {
    // SEQUENCE that holds all extension SEQUENCEs
    const extensionsSeq = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.SEQUENCE,
      true,
      extAsn1Array
    );

    // Context‑specific tag [3] that wraps the above SEQUENCE
    return node_forge.asn1.create(
      node_forge.asn1.Class.CONTEXT_SPECIFIC,
      3,
      true,
      [extensionsSeq]
    );
  }

  it('should correctly parse a critical keyUsage extension and a non‑critical basicConstraints extension', function () {
    const pki = node_forge.pki;
    const asn1 = node_forge.asn1;

    // ----- keyUsage extension (critical) -----
    const keyUsageExt = {
      name: 'keyUsage',
      critical: true,
      digitalSignature: true,
      nonRepudiation: true,
      keyEncipherment: true,
      dataEncipherment: false,
      keyAgreement: false,
      keyCertSign: false,
      cRLSign: false,
      encipherOnly: false,
      decipherOnly: false
    };
    const keyUsageAsn1 = pki.certificateExtensionToAsn1(keyUsageExt);

    // ----- basicConstraints extension (non‑critical) -----
    const basicConstraintsExt = {
      name: 'basicConstraints',
      cA: true,
      pathLenConstraint: 0,
      critical: false
    };
    const basicConstraintsAsn1 = pki.certificateExtensionToAsn1(basicConstraintsExt);

    // Build the full extensions ASN.1 object
    const extensionsAsn1 = buildExtensionsAsn1([keyUsageAsn1, basicConstraintsAsn1]);

    // Invoke the function under test
    const parsed = pki.certificateExtensionsFromAsn1(extensionsAsn1);

    // ----- Assertions -----
    assert.strictEqual(Array.isArray(parsed), true, 'Result should be an array');
    assert.strictEqual(parsed.length, 2, 'Should parse exactly two extensions');

    // keyUsage (first element)
    const parsedKeyUsage = parsed[0];
    assert.strictEqual(parsedKeyUsage.name, 'keyUsage');
    assert.strictEqual(parsedKeyUsage.id, pki.oids.keyUsage);
    assert.strictEqual(parsedKeyUsage.critical, true);
    assert.strictEqual(parsedKeyUsage.digitalSignature, true);
    assert.strictEqual(parsedKeyUsage.nonRepudiation, true);
    assert.strictEqual(parsedKeyUsage.keyEncipherment, true);
    assert.strictEqual(parsedKeyUsage.dataEnciphering, false);
    assert.strictEqual(parsedKeyUsage.keyAgreement, false);
    assert.strictEqual(parsedKeyUsage.keyCertSign, false);
    assert.strictEqual(parsedKeyUsage.cRLSign, false);
    assert.strictEqual(parsedKeyUsage.encipherOnly, false);
    assert.strictEqual(parsedKeyUsage.decipherOnly, false);

    // basicConstraints (second element)
    const parsedBC = parsed[1];
    assert.strictEqual(parsedBC.name, 'basicConstraints');
    assert.strictEqual(parsedBC.id, pki.oids.basicConstraints);
    assert.strictEqual(parsedBC.critical, false);
    assert.strictEqual(parsedBC.cA, true);
    assert.strictEqual(parsedBC.pathLenConstraint, 0);
  });

  it('should handle an unknown extension OID gracefully', function () {
    const pki = node_forge.pki;
    const asn1 = node_forge.asn1;

    // Create a dummy extension with an OID that is not known to forge
    const unknownOid = '1.2.3.4.5.6.7.8.9';
    const dummyValue = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'dummy'
    );
    const dummyExtSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // extnID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(unknownOid).getBytes()
        ),
        // extnValue (no critical flag)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          asn1.toDer(dummyValue).getBytes()
        )
      ]
    );

    const extensionsAsn1 = buildExtensionsAsn1([dummyExtSeq]);

    const parsed = pki.certificateExtensionsFromAsn1(extensionsAsn1);

    assert.strictEqual(parsed.length, 1, 'Should parse the single unknown extension');
    const parsedUnknown = parsed[0];
    assert.strictEqual(parsedUnknown.id, unknownOid);
    // No name property because OID is unknown
    assert.strictEqual(parsedUnknown.name, undefined);
    // The raw value should be present (as a string of bytes)
    assert.strictEqual(typeof parsedUnknown.value, 'string');
  });
});
