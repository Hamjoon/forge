const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.certificateToAsn1', function () {
  let keyPair;
  let cert;

  // generate a small RSA key pair once for the suite
  before(function () {
    // 512‑bit keys are enough for unit‑test speed and are supported by forge
    keyPair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  });

  // create a fresh certificate before each test
  beforeEach(function () {
    cert = node_forge.pki.createCertificate();
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

    // self‑signed: issuer == subject
    const attrs = [{
      name: 'commonName',
      value: 'example.org'
    }, {
      name: 'countryName',
      value: 'US'
    }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    cert.publicKey = keyPair.publicKey;
    // sign the cert (this also populates signatureOid, signature, etc.)
    cert.sign(keyPair.privateKey);
  });

  afterEach(function () {
    // ensure no leftover state leaks between tests
    cert = null;
  });

  after(function () {
    keyPair = null;
  });

  it('should convert a certificate to a valid ASN.1 structure', function () {
    const asn1Obj = node_forge.pki.certificateToAsn1(cert);

    // top‑level must be a SEQUENCE with three components
    assert.strictEqual(asn1Obj.tagClass, node_forge.asn1.Class.UNIVERSAL);
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.constructed, true);
    assert.ok(Array.isArray(asn1Obj.value));
    assert.strictEqual(asn1Obj.value.length, 3);

    const [tbsCertificate, signatureAlgorithm, signatureValue] = asn1Obj.value;

    // TBSCertificate should be a SEQUENCE (the exact contents are not
    // inspected here – they are covered by other forge tests)
    assert.strictEqual(tbsCertificate.type, node_forge.asn1.Type.SEQUENCE);

    // signatureAlgorithm must contain the OID that matches cert.signatureOid
    assert.strictEqual(signatureAlgorithm.type, node_forge.asn1.Type.SEQUENCE);
    const algOidNode = signatureAlgorithm.value[0];
    assert.strictEqual(algOidNode.type, node_forge.asn1.Type.OID);
    const oid = node_forge.asn1.derToOid(algOidNode.value);
    assert.strictEqual(oid, cert.signatureOid);

    // signatureValue must be a BITSTRING and its payload must equal the cert signature
    assert.strictEqual(signatureValue.type, node_forge.asn1.Type.BITSTRING);
    // first byte is the number of unused bits (always 0 in forge)
    const signatureBytes = signatureValue.value.slice(1);
    assert.strictEqual(signatureBytes, cert.signature);
  });

  it('should prefer a cached TBSCertificate over generating a new one', function () {
    // obtain the TBSCertificate once and cache it on the cert object
    const cachedTbs = node_forge.pki.getTBSCertificate(cert);
    cert.tbsCertificate = cachedTbs;

    // mutate a field that would affect a freshly generated TBSCertificate
    // (e.g., change the version). The exported ASN.1 must still contain the
    // original cached version (0x02 for v3).
    cert.version = 0x00; // v1 – if the cache were ignored this would appear

    const asn1Obj = node_forge.pki.certificateToAsn1(cert);
    const [tbsCertificate] = asn1Obj.value;

    // The returned TBSCertificate must be the exact object we cached
    assert.strictEqual(tbsCertificate, cachedTbs);
  });
});
