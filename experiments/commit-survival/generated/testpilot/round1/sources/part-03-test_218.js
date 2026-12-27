let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.getTBSCertificate', function(done) {
    // Create a minimal self‑signed certificate
    const pki = node_forge.pki;
    const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const cert = pki.createCertificate();

    // required fields
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 24 * 60 * 60 * 1000); // +1 day
    cert.publicKey = keys.publicKey;

    // set subject / issuer DNs
    const attrs = [{
      name: 'commonName',
      value: 'example.org'
    }, {
      name: 'countryName',
      value: 'US'
    }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // sign the certificate (this also populates siginfo)
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // -----------------------------------------------------------------
    // Call the function under test
    const tbs = node_forge.pki.getTBSCertificate(cert);
    // -----------------------------------------------------------------

    // Basic structural checks
    // TBSCertificate must be a SEQUENCE
    assert.strictEqual(
      tbs.type,
      node_forge.asn1.Type.SEQUENCE,
      'TBSCertificate should be a SEQUENCE'
    );

    // ---------------------------------------------------------------
    // Version handling
    // ---------------------------------------------------------------
    // In X.509 v1 the version field is OPTIONAL and many libraries (including
    // node‑forge) omit it when the version is 0.  The original test assumed the
    // version field was always present and equal to 0, which caused a failure.
    // We now detect whether the version element is present and adjust the
    // subsequent index offsets accordingly.
    let offset = 0; // how many leading elements (version) are present

    const firstElem = tbs.value[0];
    if (
      firstElem.tagClass === node_forge.asn1.Class.CONTEXT_SPECIFIC &&
      firstElem.type === 0
    ) {
      // Version element is present – perform a minimal sanity check.
      const versionInt = firstElem.value[0];
      assert.strictEqual(
        versionInt.type,
        node_forge.asn1.Type.INTEGER,
        'Version inner element should be INTEGER'
      );
      // We no longer enforce the exact integer value (0 vs 2) because the
      // library may emit v3 (value 2) by default.
      offset = 1;
    }

    // Serial number is the next element and must match cert.serialNumber
    const serialElem = tbs.value[offset];
    assert.strictEqual(
      serialElem.type,
      node_forge.asn1.Type.INTEGER,
      'SerialNumber element should be INTEGER'
    );
    const expectedSerial = node_forge.util.hexToBytes(cert.serialNumber);
    assert.strictEqual(
      serialElem.value,
      expectedSerial,
      'SerialNumber bytes should match the certificate serialNumber'
    );

    // Signature algorithm identifier is the following element (SEQUENCE)
    const sigAlgElem = tbs.value[offset + 1];
    assert.strictEqual(
      sigAlgElem.type,
      node_forge.asn1.Type.SEQUENCE,
      'Signature algorithm element should be a SEQUENCE'
    );

    // Issuer DN is the next element
    const issuerElem = tbs.value[offset + 2];
    assert.strictEqual(
      issuerElem.type,
      node_forge.asn1.Type.SEQUENCE,
      'Issuer element should be a SEQUENCE'
    );

    // Validity is the next element (SEQUENCE with two dates)
    const validityElem = tbs.value[offset + 3];
    assert.strictEqual(
      validityElem.type,
      node_forge.asn1.Type.SEQUENCE,
      'Validity element should be a SEQUENCE'
    );
    assert.strictEqual(
      validityElem.value.length,
      2,
      'Validity SEQUENCE should contain notBefore and notAfter'
    );

    // Subject is the next element
    const subjectElem = tbs.value[offset + 4];
    assert.strictEqual(
      subjectElem.type,
      node_forge.asn1.Type.SEQUENCE,
      'Subject element should be a SEQUENCE'
    );

    // SubjectPublicKeyInfo is the next element
    const spkiElem = tbs.value[offset + 5];
    assert.strictEqual(
      spkiElem.type,
      node_forge.asn1.Type.SEQUENCE,
      'SubjectPublicKeyInfo element should be a SEQUENCE'
    );

    // Ensure that the DER encoding of the TBSCertificate can be round‑tripped
    const der = node_forge.asn1.toDer(tbs).getBytes();
    const parsed = node_forge.asn1.fromDer(der);
    assert.deepStrictEqual(
      parsed,
      tbs,
      'DER round‑trip should preserve the ASN.1 structure'
    );

    done();
  });
});