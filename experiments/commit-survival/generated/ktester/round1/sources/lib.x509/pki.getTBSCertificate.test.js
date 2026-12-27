const assert = require('assert');
const node_forge = require('node-forge');

const { asn1, pki, rsa } = node_forge;

describe('pki.getTBSCertificate', function () {
  let keypair;
  let cert;

  // Generate a small RSA key pair and a basic certificate once for all tests.
  before(function () {
    // Synchronous key generation (small key for speed in tests)
    keypair = rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Create a fresh certificate
    cert = pki.createCertificate();
    cert.version = 0x02; // v3
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date('2023-01-01T00:00:00Z');
    cert.validity.notAfter = new Date('2033-01-01T00:00:00Z');

    // Issuer and subject distinguished names
    const attrs = [
      { name: 'commonName', value: 'Test CA' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'California' },
      { shortName: 'L', value: 'San Francisco' },
      { shortName: 'O', value: 'Node Forge' },
      { shortName: 'OU', value: 'Testing' }
    ];
    cert.setIssuer(attrs);
    cert.setSubject(attrs);

    // Public key
    cert.publicKey = keypair.publicKey;

    // Add a basicConstraints extension (CA:true) and a keyUsage extension
    cert.setExtensions([
      {
        name: 'basicConstraints',
        cA: true
      },
      {
        name: 'keyUsage',
        keyCertSign: true,
        digitalSignature: true
      }
    ]);

    // Sign the certificate (this also computes the TBSCertificate hash)
    cert.sign(keypair.privateKey);
  });

  after(function () {
    // Clean up references.
    keypair = null;
    cert = null;
  });

  it('should generate a TBSCertificate that matches the one inside the full certificate ASN.1', function () {
    // Full certificate ASN.1
    const certAsn1 = pki.certificateToAsn1(cert);
    // The TBSCertificate part is the first element of the SEQUENCE
    const tbsFromFull = certAsn1.value[0];
    // TBSCertificate generated directly via the function under test
    const tbsDirect = pki.getTBSCertificate(cert);

    // Compare DER encodings – they must be identical
    const derFromFull = asn1.toDer(tbsFromFull).getBytes();
    const derDirect = asn1.toDer(tbsDirect).getBytes();

    assert.strictEqual(
      derDirect,
      derFromFull,
      'Direct TBSCertificate DER does not match the one embedded in the full certificate'
    );
  });

  it('should include extensions in the TBSCertificate when present', function () {
    const tbs = pki.getTBSCertificate(cert);

    // Look for the context‑specific [3] element that holds extensions
    const extContainer = tbs.value.find(
      el => el.type === 3 && el.tagClass === asn1.Class.CONTEXT_SPECIFIC
    );

    assert.ok(extContainer, 'Extensions container (tag [3]) not found in TBSCertificate');

    // Verify that at least one extension (basicConstraints) is present inside the container
    // The container is EXPLICIT, so its first child is the SEQUENCE of extensions
    const extSeq = extContainer.value[0];
    const hasBasicConstraints = extSeq.value.some(ext => {
      const oid = asn1.derToOid(ext.value[0].value);
      return oid === pki.oids['basicConstraints'];
    });

    assert.ok(hasBasicConstraints, 'basicConstraints extension not found inside TBSCertificate extensions');
  });

  it('should correctly encode the version field as an explicit [0] INTEGER', function () {
    const tbs = pki.getTBSCertificate(cert);

    // Find the explicit [0] version field (context‑specific, tag 0)
    const versionField = tbs.value.find(
      el => el.type === 0 && el.tagClass === asn1.Class.CONTEXT_SPECIFIC
    );

    assert.ok(versionField, 'Version field not found in TBSCertificate');

    // Inside the explicit wrapper is an INTEGER
    const versionInteger = versionField.value[0];
    const versionNumber = asn1.derToInteger(versionInteger.value);
    assert.strictEqual(
      versionNumber,
      cert.version,
      'Version integer does not match certificate.version'
    );
  });
});
