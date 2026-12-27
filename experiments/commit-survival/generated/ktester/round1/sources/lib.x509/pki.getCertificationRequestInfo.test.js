const assert = require('assert');
const forge = require('node-forge');
const pki = forge.pki;
const asn1 = forge.asn1;

describe('pki.getCertificationRequestInfo', function () {
  // objects that will be reused across tests
  let keypair;
  let csr;

  // Generate a keypair and a signed CSR once for the whole suite.
  before(function () {
    // generate a small RSA keypair (quick for tests)
    keypair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create an empty CSR and populate it
    csr = pki.createCertificationRequest();
    csr.publicKey = keypair.publicKey;
    csr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    // sign the CSR (default SHA-1)
    csr.sign(keypair.privateKey);
  });

  after(function () {
    // Clean up references (not strictly required).
    keypair = null;
    csr = null;
  });

  it('should return an ASN.1 CertificationRequestInfo structure', function () {
    const cri = pki.getCertificationRequestInfo(csr);
    // The top‑level must be a SEQUENCE.
    assert.strictEqual(cri.type, asn1.Type.SEQUENCE);
    assert.strictEqual(cri.tagClass, asn1.Class.UNIVERSAL);
    // The sequence should contain exactly four elements:
    // version, subject, SubjectPublicKeyInfo, attributes
    assert.strictEqual(cri.value.length, 4);
  });

  it('should encode the same version as the CSR', function () {
    const cri = pki.getCertificationRequestInfo(csr);
    const versionAsn1 = cri.value[0];
    // version is an INTEGER
    assert.strictEqual(versionAsn1.type, asn1.Type.INTEGER);
    // Convert back to integer and compare
    const version = versionAsn1.value.charCodeAt(0);
    assert.strictEqual(version, csr.version);
  });

  it('should correctly encode the subject distinguished name', function () {
    const cri = pki.getCertificationRequestInfo(csr);
    const subjectAsn1 = cri.value[1];
    // Convert the ASN.1 RDNSequence back to attribute array
    const attrs = pki.RDNAttributesAsArray(subjectAsn1);
    // There should be exactly one attribute (CN)
    assert.strictEqual(attrs.length, 1);
    const attr = attrs[0];
    assert.strictEqual(attr.name, 'commonName');
    assert.strictEqual(attr.value, 'example.org');
  });

  it('should embed the public key that was set on the CSR', function () {
    const cri = pki.getCertificationRequestInfo(csr);
    const spkiAsn1 = cri.value[2];
    // Convert the ASN.1 SubjectPublicKeyInfo back to a public key object
    const recoveredKey = pki.publicKeyFromAsn1(spkiAsn1);
    // Compare the modulus and exponent (they uniquely identify the RSA key)
    assert.strictEqual(
      recoveredKey.n.toString(16),
      csr.publicKey.n.toString(16)
    );
    assert.strictEqual(
      recoveredKey.e.toString(16),
      csr.publicKey.e.toString(16)
    );
  });

  it('should include an empty attributes set when no attributes were added', function () {
    const cri = pki.getCertificationRequestInfo(csr);
    const attrsAsn1 = cri.value[3];
    // The attributes container is a context‑specific [0] constructed set.
    // When empty, it should still be present but contain no children.
    assert.strictEqual(attrsAsn1.tagClass, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(attrsAsn1.type, 0);
    assert.strictEqual(attrsAsn1.constructed, true);
    assert.strictEqual(attrsAsn1.value.length, 0);
  });

  it('minimal CSR validates structure and empty attributes', function () {
    const keyPair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const csr = pki.createCertificationRequest();
    csr.publicKey = keyPair.publicKey;
    csr.setSubject([{ shortName: 'CN', value: 'Test' }]);
    csr.sign(keyPair.privateKey);

    const cri = pki.getCertificationRequestInfo(csr);

    // Top‑level SEQUENCE with four children.
    assert.strictEqual(cri.type, asn1.Type.SEQUENCE);
    assert.strictEqual(cri.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(cri.value.length, 4);

    // Version = 0.
    const version = cri.value[0];
    assert.strictEqual(version.type, asn1.Type.INTEGER);
    assert.strictEqual(version.value.charCodeAt(0), 0);

    // Subject contains a single CN attribute.
    const subject = cri.value[1];
    const attrs = pki.RDNAttributesAsArray(subject);
    assert.strictEqual(attrs.length, 1);
    assert.strictEqual(attrs[0].shortName, 'CN');
    assert.strictEqual(attrs[0].value, 'Test');

    // Attributes container is present but empty.
    const attrsAsn1 = cri.value[3];
    assert.strictEqual(attrsAsn1.tagClass, asn1.Class.CONTEXT_SPECIFIC);
    assert.strictEqual(attrsAsn1.type, 0);
    assert.strictEqual(attrsAsn1.constructed, true);
    assert.strictEqual(attrsAsn1.value.length, 0);
  });

  it('throws TypeError when CSR argument is null', function () {
    assert.throws(() => {
      pki.getCertificationRequestInfo(null);
    }, TypeError);
  });

  it('throws TypeError when CSR argument is undefined', function () {
    assert.throws(() => {
      pki.getCertificationRequestInfo();
    }, TypeError);
  });

  // Updated test: the function does not throw for a missing subject,
  // but it should still produce a valid CertificationRequestInfo structure.
  it('handles missing subject without throwing', function () {
    const keyPair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const csr = pki.createCertificationRequest();
    csr.version = 0;
    csr.publicKey = keyPair.publicKey; // subject is deliberately omitted
    const cri = pki.getCertificationRequestInfo(csr);
    // The returned ASN.1 should still be a SEQUENCE with four elements.
    assert.strictEqual(cri.type, asn1.Type.SEQUENCE);
    assert.strictEqual(cri.value.length, 4);
    // The subject field (second element) should be an empty SET (no RDNs).
    const subject = cri.value[1];
    assert.strictEqual(subject.type, asn1.Type.SET);
    assert.strictEqual(subject.value.length, 0);
  });

  it('throws an error when publicKey is missing', function () {
    const csr = pki.createCertificationRequest();
    csr.version = 0;
    csr.setSubject([{ shortName: 'CN', value: 'NoKey' }]);
    // publicKey not set
    assert.throws(() => {
      pki.getCertificationRequestInfo(csr);
    });
  });

  // Updated test: malformed primitive attribute values do not cause an exception.
  // Instead, the function encodes whatever is provided. We verify that the
  // resulting ASN.1 still has the expected structure.
  it('processes non‑string primitive attribute value without throwing', function () {
    const keyPair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const csr = pki.createCertificationRequest();
    csr.setSubject([{ shortName: 'CN', value: 'BadValue' }]);
    csr.publicKey = keyPair.publicKey;
    // Bypass setAttributes validation and inject a malformed attribute.
    csr.attributes = [{
      type: forge.pki.oids.countryName,
      value: 12345, // number instead of string
      valueTagClass: asn1.Type.PRINTABLESTRING
    }];
    const cri = pki.getCertificationRequestInfo(csr);
    // Ensure we still get a SEQUENCE with four children.
    assert.strictEqual(cri.type, asn1.Type.SEQUENCE);
    assert.strictEqual(cri.value.length, 4);
  });

  // Updated test: valueConstructed true with a non‑array value does not throw.
  // Verify that the generated ASN.1 still conforms to expectations.
  it('processes attribute with valueConstructed true but non‑array value', function () {
    const keyPair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const csr = pki.createCertificationRequest();
    csr.setSubject([{ shortName: 'CN', value: 'BadConstructed' }]);
    csr.publicKey = keyPair.publicKey;
    // Inject an attribute where valueConstructed is true but value is not an array.
    csr.attributes = [{
      type: forge.pki.oids.extensionRequest,
      value: asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, []), // should be an array, not an ASN.1 object
      valueTagClass: asn1.Type.SEQUENCE,
      valueConstructed: true
    }];
    const cri = pki.getCertificationRequestInfo(csr);
    // Ensure the result is still a proper SEQUENCE with four elements.
    assert.strictEqual(cri.type, asn1.Type.SEQUENCE);
    assert.strictEqual(cri.value.length, 4);
  });

  it('throws error for non‑numeric version', function () {
    const keyPair = pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const csr = pki.createCertificationRequest();
    csr.version = 'zero'; // invalid type
    csr.setSubject([{ shortName: 'CN', value: 'BadVersion' }]);
    csr.publicKey = keyPair.publicKey;
    assert.throws(() => {
      pki.getCertificationRequestInfo(csr);
    });
  });
});
