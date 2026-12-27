let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.certificateExtensionFromAsn1', function(done) {
    const asn1 = node_forge.asn1;
    const pki = node_forge.pki;
    const util = node_forge.util;

    // Helper to build an Extension ASN.1 object
    function makeExtension(oid, innerDerBytes, critical) {
      // extnID
      const extnID = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OID,
        false,
        asn1.oidToDer(oid).getBytes()
      );
      // optional critical flag
      const crit = critical
        ? asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.BOOLEAN,
            false,
            String.fromCharCode(0xFF)
          )
        : null;
      // extnValue (OCTET STRING containing the DER of the inner value)
      const extnValue = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.OCTETSTRING,
        false,
        innerDerBytes
      );
      // Build the SEQUENCE for the extension
      const seqVals = crit ? [extnID, crit, extnValue] : [extnID, extnValue];
      return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, seqVals);
    }

    // ---------- keyUsage ----------
    // BIT STRING: unused bits = 0, flags 0xA0 (digitalSignature + keyEncipherment)
    const keyUsageBitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      String.fromCharCode(0x00) + String.fromCharCode(0xA0)
    );
    const keyUsageExt = makeExtension(
      '2.5.29.15',
      asn1.toDer(keyUsageBitString).getBytes(),
      false
    );
    const keyUsageObj = pki.certificateExtensionFromAsn1(keyUsageExt);
    assert.strictEqual(keyUsageObj.id, '2.5.29.15');
    assert.strictEqual(keyUsageObj.name, 'keyUsage');
    assert.strictEqual(keyUsageObj.digitalSignature, true);
    assert.strictEqual(keyUsageObj.keyEncipherment, true);
    assert.strictEqual(keyUsageObj.nonRepudiation, false);
    assert.strictEqual(keyUsageObj.cRLSign, false);

    // ---------- basicConstraints ----------
    // SEQUENCE: BOOLEAN true (cA) + INTEGER 0 (pathLenConstraint)
    const basicConstraintsSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.BOOLEAN,
          false,
          String.fromCharCode(0xFF)
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          String.fromCharCode(0x00) // value 0
        )
      ]
    );
    const basicConstraintsExt = makeExtension(
      '2.5.29.19',
      asn1.toDer(basicConstraintsSeq).getBytes(),
      false
    );
    const bcObj = pki.certificateExtensionFromAsn1(basicConstraintsExt);
    assert.strictEqual(bcObj.id, '2.5.29.19');
    assert.strictEqual(bcObj.name, 'basicConstraints');
    assert.strictEqual(bcObj.cA, true);
    assert.strictEqual(bcObj.pathLenConstraint, 0);

    // ---------- extKeyUsage ----------
    // SEQUENCE of two OIDs: serverAuth (1.3.6.1.5.5.7.3.1) and clientAuth (1.3.6.1.5.5.7.3.2)
    const extKeyUsageSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer('1.3.6.1.5.5.7.3.1').getBytes()
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer('1.3.6.1.5.5.7.3.2').getBytes()
        )
      ]
    );
    const extKeyUsageExt = makeExtension(
      '2.5.29.37',
      asn1.toDer(extKeyUsageSeq).getBytes(),
      false
    );
    const ekuObj = pki.certificateExtensionFromAsn1(extKeyUsageExt);
    assert.strictEqual(ekuObj.id, '2.5.29.37');
    assert.strictEqual(ekuObj.name, 'extKeyUsage');
    assert.strictEqual(ekuObj.serverAuth, true);
    assert.strictEqual(ekuObj.clientAuth, true);

    // ---------- nsCertType ----------
    // BIT STRING: unused bits = 0, flags 0xA0 (client + email)
    const nsCertTypeBitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      String.fromCharCode(0x00) + String.fromCharCode(0xA0)
    );
    const nsCertTypeExt = makeExtension(
      '2.16.840.1.113730.1.1',
      asn1.toDer(nsCertTypeBitString).getBytes(),
      false
    );
    const nsObj = pki.certificateExtensionFromAsn1(nsCertTypeExt);
    assert.strictEqual(nsObj.id, '2.16.840.1.113730.1.1');
    assert.strictEqual(nsObj.name, 'nsCertType');
    assert.strictEqual(nsObj.client, true);
    assert.strictEqual(nsObj.email, true);
    assert.strictEqual(nsObj.server, false);

    // ---------- subjectAltName ----------
    // SEQUENCE with one GeneralName: dNSName (type 2) = "example.com"
    const dnsName = asn1.create(
      asn1.Class.CONTEXT_SPECIFIC,
      2,
      false,
      'example.com'
    );
    const sanSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [dnsName]
    );
    const sanExt = makeExtension(
      '2.5.29.17',
      asn1.toDer(sanSeq).getBytes(),
      false
    );
    const sanObj = pki.certificateExtensionFromAsn1(sanExt);
    assert.strictEqual(sanObj.id, '2.5.29.17');
    assert.strictEqual(sanObj.name, 'subjectAltName');
    assert.strictEqual(Array.isArray(sanObj.altNames), true);
    assert.strictEqual(sanObj.altNames.length, 1);
    assert.strictEqual(sanObj.altNames[0].type, 2);
    assert.strictEqual(sanObj.altNames[0].value, 'example.com');

    // ---------- subjectKeyIdentifier ----------
    // OCTET STRING containing raw bytes "abcd"
    const skiInner = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OCTETSTRING,
      false,
      'abcd'
    );
    const skiExt = makeExtension(
      '2.5.29.14',
      asn1.toDer(skiInner).getBytes(),
      false
    );
    const skiObj = pki.certificateExtensionFromAsn1(skiExt);
    assert.strictEqual(skiObj.id, '2.5.29.14');
    assert.strictEqual(skiObj.name, 'subjectKeyIdentifier');
    assert.strictEqual(skiObj.subjectKeyIdentifier, util.bytesToHex('abcd'));

    done();
  });
});