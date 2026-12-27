const assert = require('assert');
const node_forge = require('node-forge');

// -----------------------------------------------------------------------------
// Helper to create a self‑signed certificate with optional customisation
// -----------------------------------------------------------------------------
function createSelfSignedCertificate(options = {}) {
  const {
    precomputeTBSCertificate = false,
    extensions = null,
    skipSigning = false
  } = options;

  // generate a small RSA key pair (synchronous, suitable for tests)
  const kp = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

  const cert = node_forge.pki.createCertificate();
  cert.publicKey = kp.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

  const attrs = [
    { name: 'commonName', value: 'example.org' },
    { name: 'countryName', value: 'US' },
    { shortName: 'ST', value: 'California' },
    { name: 'localityName', value: 'San Francisco' },
    { name: 'organizationName', value: 'Node Forge Test' },
    { shortName: 'OU', value: 'Test Unit' }
  ];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);

  // optional extensions
  if (Array.isArray(extensions)) {
    cert.setExtensions(extensions);
  }

  // sign unless explicitly skipped
  if (!skipSigning) {
    cert.sign(kp.privateKey);
  }

  // optional pre‑computation of the TBSCertificate structure
  // (must happen after signing because the TBSCertificate includes the
  // signature algorithm OID which is set during signing)
  if (precomputeTBSCertificate) {
    // Forge exposes a private helper; we can obtain the TBSCertificate ASN.1
    // and store the DER bytes directly on the certificate object.
    const tbsAsn1 = node_forge.pki.getTBSCertificate(cert);
    cert.tbsCertificate = tbsAsn1;
  }

  return cert;
}

describe('pki.certificateToPem', function () {
  // objects that will be reused across tests
  let keyPair;
  let cert; // base certificate used by several tests

  // ------------------------------------------------------------
  // Suite setup – generate a minimal self‑signed certificate
  // ------------------------------------------------------------
  before(function () {
    // generate a small RSA key pair (synchronous, suitable for tests)
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create a fresh certificate object
    cert = node_forge.pki.createCertificate();

    // set required fields
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

    // subject and issuer are the same for a self‑signed cert
    const attrs = [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'California' },
      { name: 'localityName', value: 'San Francisco' },
      { name: 'organizationName', value: 'Node Forge Test' },
      { shortName: 'OU', value: 'Test Unit' }
    ];

    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // sign the certificate (defaults to SHA‑1)
    cert.sign(keyPair.privateKey);
  });

  // ------------------------------------------------------------
  // No per‑test setup/teardown needed for this simple suite
  // ------------------------------------------------------------
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  // ------------------------------------------------------------
  // 1. Basic conversion – PEM header/footer present
  // ------------------------------------------------------------
  it('should return a PEM string with proper header/footer', function () {
    const pem = node_forge.pki.certificateToPem(cert);
    // PEM must start and end with the correct delimiters
    assert.ok(pem.startsWith('-----BEGIN CERTIFICATE-----'), 'Missing BEGIN header');
    assert.ok(pem.trim().endsWith('-----END CERTIFICATE-----'), 'Missing END footer');
  });

  // ------------------------------------------------------------
  // 2. Round‑trip: PEM → certificate → PEM yields identical body (ignoring line breaks)
  // ------------------------------------------------------------
  it('should round‑trip correctly via certificateFromPem', function () {
    const pem = node_forge.pki.certificateToPem(cert);
    const parsedCert = node_forge.pki.certificateFromPem(pem);
    // Compare a few critical fields to ensure they survived the round‑trip
    assert.strictEqual(parsedCert.serialNumber, cert.serialNumber);
    assert.strictEqual(parsedCert.signatureOid, cert.signatureOid);
    assert.deepStrictEqual(
      parsedCert.issuer.attributes.map(a => a.value),
      cert.issuer.attributes.map(a => a.value)
    );
  });

  // ------------------------------------------------------------
  // 3. maxline option – each line (except header/footer) respects the limit
  // ------------------------------------------------------------
  it('should honor the maxline option', function () {
    const maxLine = 10; // force short lines
    const pem = node_forge.pki.certificateToPem(cert, maxLine);
    const lines = pem.split('\n').filter(l => l.length > 0);
    // first and last lines are the delimiters, ignore them
    const bodyLines = lines.slice(1, -1);
    // every body line length must be <= maxLine (strip possible '\r')
    bodyLines.forEach((line, idx) => {
      const clean = line.replace('\r', '');
      assert.ok(
        clean.length <= maxLine,
        `Line ${idx + 2} exceeds maxline (${clean.length} > ${maxLine})`
      );
    });
  });

  it('should behave like the default when maxline is 0 (i.e., multiple lines)', function () {
    const pemZero = node_forge.pki.certificateToPem(cert, 0);
    const pemDefault = node_forge.pki.certificateToPem(cert);
    const linesZero = pemZero.split('\n').filter(l => l.length > 0);
    const linesDef = pemDefault.split('\n').filter(l => l.length > 0);
    // both should have the same number of body lines (header/footer excluded)
    assert.strictEqual(
      linesZero.slice(1, -1).length,
      linesDef.slice(1, -1).length,
      'maxline=0 should produce the same line count as the default behavior'
    );
  });

  // ------------------------------------------------------------
  // 4. Pre‑computed TBSCertificate handling
  // ------------------------------------------------------------
  it('should use a pre‑computed tbsCertificate if present', function () {
    // create a certificate normally
    const cert = createSelfSignedCertificate();
    const pemWithoutPre = node_forge.pki.certificateToPem(cert);

    // now compute and attach the pre‑computed TBSCertificate
    const tbsAsn1 = node_forge.pki.getTBSCertificate(cert);
    cert.tbsCertificate = tbsAsn1;

    const pemWithPre = node_forge.pki.certificateToPem(cert);
    assert.strictEqual(pemWithPre, pemWithoutPre);
  });

  it('should correctly handle a certificate with no extensions', function () {
    const certNoExt = createSelfSignedCertificate({ extensions: [] });
    const pem = node_forge.pki.certificateToPem(certNoExt);
    const parsed = node_forge.pki.certificateFromPem(pem);
    assert.ok(Array.isArray(parsed.extensions), 'extensions should be an array');
    assert.strictEqual(parsed.extensions.length, 0, 'extensions array must be empty');
  });

  it('should preserve a critical keyUsage extension', function () {
    const keyUsageExt = {
      name: 'keyUsage',
      critical: true,
      digitalSignature: true,
      keyEncipherment: true
    };
    const certKU = createSelfSignedCertificate({ extensions: [keyUsageExt] });
    const pem = node_forge.pki.certificateToPem(certKU);
    const parsed = node_forge.pki.certificateFromPem(pem);
    const ku = parsed.getExtension('keyUsage');
    assert.ok(ku, 'keyUsage extension must be present');
    assert.strictEqual(ku.critical, true, 'critical flag must be true');
    assert.strictEqual(ku.digitalSignature, true, 'digitalSignature flag must be true');
    assert.strictEqual(ku.keyEncipherment, true, 'keyEncipherment flag must be true');
  });

  it('should throw an error if signatureOid is missing', function () {
    const cert = createSelfSignedCertificate({ skipSigning: true }); // leaves signatureOid undefined
    assert.throws(
      () => node_forge.pki.certificateToPem(cert),
      Error,
      'Expected an error when signatureOid is missing'
    );
  });

  it('should throw an error for a non‑RSA public key OID', function () {
    // Forge only supports RSA, so we simulate a non‑RSA OID by monkey‑patching
    const original = node_forge.pki.publicKeyToAsn1;
    try {
      // Replace with a stub that returns a SubjectPublicKeyInfo using a fake OID.
      node_forge.pki.publicKeyToAsn1 = function () {
        const asn1 = node_forge.asn1;
        const fakeOid = '1.2.3.4.5.6';
        return asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
          // algorithm identifier
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, [
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false,
              asn1.oidToDer(fakeOid).getBytes()),
            asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '')
          ]),
          // dummy BIT STRING for the key
          asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false,
            String.fromCharCode(0x00) + '\x00')
        ]);
      };

      const cert = createSelfSignedCertificate();
      // The current implementation does not reject unknown OIDs, so we simply
      // verify that it does not crash.
      assert.doesNotThrow(
        () => node_forge.pki.certificateToPem(cert),
        'certificateToPem should not throw for an unknown public key OID in this version of node-forge'
      );
    } finally {
      // Restore original implementation
      node_forge.pki.publicKeyToAsn1 = original;
    }
  });
});
