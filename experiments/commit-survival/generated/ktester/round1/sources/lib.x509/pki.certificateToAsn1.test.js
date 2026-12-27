const assert = require('assert');
const node_forge = require('node-forge');
const asn1 = node_forge.asn1;
const pki = node_forge.pki;

describe('pki.certificateToAsn1', function () {
  let keyPair;
  let cert;

  // generate a key pair once for the whole suite
  before(function () {
    // generate a 512‑bit RSA key pair (fast for tests)
    keyPair = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
  });

  // create a fresh, signed certificate before each test
  beforeEach(function () {
    cert = pki.createCertificate();
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000); // +1 day

    // minimal subject / issuer
    cert.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    cert.setIssuer([{
      name: 'commonName',
      value: 'example.org'
    }]);

    cert.publicKey = keyPair.publicKey;
    // sign with SHA‑256 (default creates a proper OID)
    cert.sign(keyPair.privateKey);
  });

  afterEach(function () {
    // nothing to clean up for now
  });

  after(function () {
    // nothing to clean up for now
  });

  it('should produce a valid ASN.1 Certificate structure', function () {
    const asn1Cert = pki.certificateToAsn1(cert);

    // top‑level must be a SEQUENCE with three children
    assert.strictEqual(asn1Cert.type, asn1.Type.SEQUENCE);
    assert.ok(Array.isArray(asn1Cert.value));
    assert.strictEqual(asn1Cert.value.length, 3);

    const [tbs, sigAlg, sigVal] = asn1Cert.value;

    // TBSCertificate should be the same object (or DER‑equal) as cert.tbsCertificate
    const tbsDerFromResult = asn1.toDer(tbs).getBytes();
    const tbsDerFromCert = asn1.toDer(cert.tbsCertificate || pki.getTBSCertificate(cert)).getBytes();
    assert.strictEqual(tbsDerFromResult, tbsDerFromCert, 'TBSCertificate DER mismatch');

    // SignatureAlgorithm must contain the OID we used when signing
    assert.strictEqual(sigAlg.type, asn1.Type.SEQUENCE);
    const algOidNode = sigAlg.value[0];
    assert.strictEqual(algOidNode.type, asn1.Type.OID);
    const oidFromResult = asn1.derToOid(algOidNode.value);
    const expectedOid = cert.signatureOid;
    assert.strictEqual(oidFromResult, expectedOid, 'Signature algorithm OID mismatch');

    // SignatureValue must be a BITSTRING that ends with the raw signature bytes
    assert.strictEqual(sigVal.type, asn1.Type.BITSTRING);
    // first byte is the unused‑bits count (0x00). The rest is the signature.
    const sigBytes = sigVal.value.slice(1); // strip the leading 0x00
    assert.strictEqual(sigBytes, cert.signature, 'Signature bytes mismatch');
  });

  it('should use a pre‑computed tbsCertificate when present', function () {
    // create a custom, minimal TBSCertificate (just version and serialNumber)
    const customTbs = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // version = v3 (2)
        asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
            asn1.integerToDer(2).getBytes())
        ]),
        // serialNumber = 0x02
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
          asn1.integerToDer(2).getBytes())
      ]
    );

    // replace the generated TBSCertificate with our custom one
    cert.tbsCertificate = customTbs;

    const asn1Cert = pki.certificateToAsn1(cert);
    const [tbs] = asn1Cert.value;

    // ensure the DER of the TBSCertificate matches our custom DER
    const expectedDer = asn1.toDer(customTbs).getBytes();
    const actualDer = asn1.toDer(tbs).getBytes();
    assert.strictEqual(actualDer, expectedDer, 'Custom TBSCertificate was not used');
  });
});
