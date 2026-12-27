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
    assert.strictEqual(tbs.type, node_forge.asn1.Type.SEQUENCE,
      'TBSCertificate should be a SEQUENCE');

    // The first element is the version (context‑specific tag 0)
    const versionElem = tbs.value[0];
    assert.strictEqual(versionElem.tagClass, node_forge.asn1.Class.CONTEXT_SPECIFIC,
      'Version element should be context‑specific');
    assert.strictEqual(versionElem.type, 0, 'Version element tag number should be 0');
    // Inside it should be an INTEGER with value 0 (v1)
    const versionInt = versionElem.value[0];
    assert.strictEqual(versionInt.type, node_forge.asn1.Type.INTEGER,
      'Version inner element should be INTEGER');
    const versionBytes = versionInt.value;
    // DER encoding of integer 0 is 0x00
    assert.strictEqual(versionBytes, String.fromCharCode(0x00),
      'Version should be 0 (v1)');

    // Serial number is the second element and must match cert.serialNumber
    const serialElem = tbs.value[1];
    assert.strictEqual(serialElem.type, node_forge.asn1.Type.INTEGER,
      'SerialNumber element should be INTEGER');
    const expectedSerial = node_forge.util.hexToBytes(cert.serialNumber);
    assert.strictEqual(serialElem.value, expectedSerial,
      'SerialNumber bytes should match the certificate serialNumber');

    // Signature algorithm identifier is the third element (SEQUENCE)
    const sigAlgElem = tbs.value[2];
    assert.strictEqual(sigAlgElem.type, node_forge.asn1.Type.SEQUENCE,
      'Signature algorithm element should be a SEQUENCE');

    // Issuer DN is the fourth element
    const issuerElem = tbs.value[3];
    assert.strictEqual(issuerElem.type, node_forge.asn1.Type.SEQUENCE,
      'Issuer element should be a SEQUENCE');

    // Validity is the fifth element (SEQUENCE with two dates)
    const validityElem = tbs.value[4];
    assert.strictEqual(validityElem.type, node_forge.asn1.Type.SEQUENCE,
      'Validity element should be a SEQUENCE');
    assert.strictEqual(validityElem.value.length, 2,
      'Validity SEQUENCE should contain notBefore and notAfter');

    // Subject is the sixth element
    const subjectElem = tbs.value[5];
    assert.strictEqual(subjectElem.type, node_forge.asn1.Type.SEQUENCE,
      'Subject element should be a SEQUENCE');

    // SubjectPublicKeyInfo is the seventh element
    const spkiElem = tbs.value[6];
    assert.strictEqual(spkiElem.type, node_forge.asn1.Type.SEQUENCE,
      'SubjectPublicKeyInfo element should be a SEQUENCE');

    // Ensure that the DER encoding of the TBSCertificate can be round‑tripped
    const der = node_forge.asn1.toDer(tbs).getBytes();
    const parsed = node_forge.asn1.fromDer(der);
    assert.deepStrictEqual(parsed, tbs, 'DER round‑trip should preserve the ASN.1 structure');

    done();
  });
});