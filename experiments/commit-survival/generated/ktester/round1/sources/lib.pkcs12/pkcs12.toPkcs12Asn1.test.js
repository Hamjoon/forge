const assert = require('assert');
const node_forge = require('node-forge');

describe('pkcs12.toPkcs12Asn1', function () {
  // Hold generated key and certificate for the whole suite
  let privateKey;
  let certificate;

  // Generate a small RSA key pair and a self‑signed certificate once before
  // any test runs.  The operations are asynchronous, so we return a Promise.
  before(function () {
    return new Promise((resolve, reject) => {
      // generate a 512‑bit RSA key (fast for tests)
      node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, (err, keypair) => {
        if (err) {
          return reject(err);
        }
        privateKey = keypair.privateKey;

        // create a minimal self‑signed cert
        certificate = node_forge.pki.createCertificate();
        certificate.serialNumber = '01';
        const now = new Date();
        certificate.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
        certificate.validity.notAfter = new Date(now.getTime() + 600000); // 10 min later
        const attrs = [{ name: 'commonName', value: 'example.org' }];
        certificate.setSubject(attrs);
        certificate.setIssuer(attrs);
        certificate.publicKey = keypair.publicKey;
        // self‑sign with SHA‑1 (default in forge)
        certificate.sign(privateKey);
        resolve();
      });
    });
  });

  after(function () {
    // Clean up references (helps GC in long test runs)
    privateKey = null;
    certificate = null;
  });

  it('should create a valid ASN.1 PFX structure without a password', function () {
    const asn1 = node_forge.pkcs12.toPkcs12Asn1(privateKey, certificate, null);
    // Basic sanity checks on the returned ASN.1 object
    assert.ok(asn1, 'Returned ASN.1 object should be truthy');
    assert.strictEqual(
      asn1.type,
      node_forge.asn1.Type.SEQUENCE,
      'Top‑level should be a SEQUENCE'
    );
    // version is the first element in the SEQUENCE
    const versionEl = asn1.value[0];
    assert.strictEqual(
      versionEl.type,
      node_forge.asn1.Type.INTEGER,
      'Version element should be INTEGER'
    );
    // version value must be 3 (encoded as a single byte with charCode 3)
    assert.strictEqual(
      versionEl.value.charCodeAt(0),
      3,
      'PKCS#12 version must be 3'
    );

    // macData may be present (as an empty MAC) or omitted when no password is supplied.
    const macData = asn1.value[2];
    if (macData) {
      // If present, it should follow the expected SEQUENCE structure.
      assert.strictEqual(
        macData.type,
        node_forge.asn1.Type.SEQUENCE,
        'macData should be a SEQUENCE when present'
      );
      assert.strictEqual(
        macData.value.length,
        3,
        'macData SEQUENCE should contain three elements when present'
      );
    } else {
      // If omitted, that's also acceptable.
      assert.ok(true);
    }
  });

  it('should include MAC data when a password is supplied', function () {
    const password = 'testPassword';
    const asn1 = node_forge.pkcs12.toPkcs12Asn1(privateKey, certificate, password, {
      // use small iteration count and salt for speed in tests
      count: 1,
      saltSize: 8,
      useMac: true
    });
    assert.ok(asn1, 'Returned ASN.1 object should be truthy');
    // macData is the third element in the outer SEQUENCE
    const macData = asn1.value[2];
    assert.ok(macData, 'macData must be present when a password is given');
    // Verify that macData follows the expected structure (SEQUENCE with three children)
    assert.strictEqual(
      macData.type,
      node_forge.asn1.Type.SEQUENCE,
      'macData should be a SEQUENCE'
    );
    assert.strictEqual(
      macData.value.length,
      3,
      'macData SEQUENCE should contain three elements'
    );
  });
});
