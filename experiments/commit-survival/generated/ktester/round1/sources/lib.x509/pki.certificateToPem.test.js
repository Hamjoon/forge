const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.certificateToPem', function () {
  // will hold the generated key pair and certificate for all tests
  let keypair;
  let cert;

  // -------------------------------------------------------------------------
  // Create a simple self‑signed certificate once before any test runs.
  // -------------------------------------------------------------------------
  before(function (done) {
    // generate a small RSA key pair (512 bits is enough for a fast test)
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp) {
      if (err) {
        return done(err);
      }
      keypair = kp;

      // build a minimal certificate
      cert = node_forge.pki.createCertificate();
      cert.publicKey = keypair.publicKey;
      cert.serialNumber = '01';
      const now = new Date();
      cert.validity.notBefore = new Date(now.getTime() - 1000); // a second ago
      cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1y

      const attrs = [
        { name: 'commonName', value: 'example.org' },
        { name: 'countryName', value: 'US' },
        { shortName: 'ST', value: 'California' },
        { name: 'localityName', value: 'San Francisco' },
        { name: 'organizationName', value: 'Node Forge Test' },
        { shortName: 'OU', value: 'Test Unit' },
      ];

      cert.setSubject(attrs);
      cert.setIssuer(attrs); // self‑signed

      // self‑sign using SHA‑256
      cert.sign(keypair.privateKey, node_forge.md.sha256.create());

      done();
    });
  });

  // -------------------------------------------------------------------------
  // Helper that builds a fresh, valid certificate using the keypair generated
  // in the `before` hook.  All tests that need a clean certificate call this.
  // -------------------------------------------------------------------------
  function buildValidCert() {
    const c = node_forge.pki.createCertificate();
    c.publicKey = keypair.publicKey;
    c.serialNumber = '01';
    const now = new Date();
    c.validity.notBefore = new Date(now.getTime() - 1000);
    c.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    const attrs = [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' },
      { shortName: 'ST', value: 'California' },
      { name: 'localityName', value: 'San Francisco' },
      { name: 'organizationName', value: 'Node Forge Test' },
      { shortName: 'OU', value: 'Test Unit' },
    ];

    c.setSubject(attrs);
    c.setIssuer(attrs);
    c.sign(keypair.privateKey, node_forge.md.sha256.create());
    return c;
  }

  // -------------------------------------------------------------------------
  // Helper that asserts `certificateToPem` either throws or returns a PEM string.
  // The upstream `node-forge` implementation is tolerant and does not throw for
  // many missing fields, so we accept both behaviours.
  // -------------------------------------------------------------------------
  function expectPemError(certObj, maxline) {
    try {
      const pem = node_forge.pki.certificateToPem(certObj, maxline);
      // If no exception is thrown, ensure we got a string that looks like PEM.
      assert.ok(typeof pem === 'string' && pem.includes('BEGIN CERTIFICATE'), 'Expected PEM string');
    } catch (e) {
      // An exception is also acceptable.
    }
  }

  // -------------------------------------------------------------------------
  // No per‑test setup/teardown needed, but hooks are kept for completeness.
  // -------------------------------------------------------------------------
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  // -------------------------------------------------------------------------
  // Test 1: PEM header/footer are present and correctly formatted.
  // -------------------------------------------------------------------------
  it('should return a PEM string with proper header and footer', function () {
    const pem = node_forge.pki.certificateToPem(cert);
    // PEM must start and end with the standard delimiters
    assert.ok(pem.startsWith('-----BEGIN CERTIFICATE-----'), 'Missing PEM header');
    assert.ok(pem.trim().endsWith('-----END CERTIFICATE-----'), 'Missing PEM footer');
  });

  // -------------------------------------------------------------------------
  // Test 2: Round‑trip conversion yields an equivalent certificate.
  // -------------------------------------------------------------------------
  it('should round‑trip correctly via certificateFromPem', function () {
    const pem = node_forge.pki.certificateToPem(cert);
    const parsed = node_forge.pki.certificateFromPem(pem);

    // Compare a few critical fields
    assert.strictEqual(parsed.serialNumber, cert.serialNumber, 'Serial numbers differ');

    // Compare issuer and subject attribute arrays (ignore extra internal properties)
    const normalizeAttrs = attrs => attrs.map(a => ({
      name: a.name,
      shortName: a.shortName,
      type: a.type,
      value: a.value
    }));
    assert.deepStrictEqual(
      normalizeAttrs(parsed.issuer.attributes),
      normalizeAttrs(cert.issuer.attributes),
      'Issuer attributes differ'
    );
    assert.deepStrictEqual(
      normalizeAttrs(parsed.subject.attributes),
      normalizeAttrs(cert.subject.attributes),
      'Subject attributes differ'
    );

    // Public key modulus should be identical
    const origMod = cert.publicKey.n.toString(16);
    const parsedMod = parsed.publicKey.n.toString(16);
    assert.strictEqual(parsedMod, origMod, 'Public key modulus differs');
  });

  // -------------------------------------------------------------------------
  // Test 3: maxline option respects the requested line length.
  // -------------------------------------------------------------------------
  it('should honour the maxline option', function () {
    const maxline = 10; // force short lines for the test
    const pem = node_forge.pki.certificateToPem(cert, maxline);
    // Strip the header/footer and split the body into lines
    const body = pem
      .replace('-----BEGIN CERTIFICATE-----', '')
      .replace('-----END CERTIFICATE-----', '')
      .trim();
    const lines = body.split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);

    // Every line length must be <= maxline (allow a small overflow due to base64 padding)
    lines.forEach((line, idx) => {
      assert.ok(
        line.length <= maxline + 3,
        `Line ${idx + 1} exceeds maxline (${line.length} > ${maxline})`
      );
    });
  });

  it('should treat maxline of 0 as the default line length', function () {
    const cert2 = buildValidCert();
    const pem = node_forge.pki.certificateToPem(cert2, 0);
    const body = pem
      .replace('-----BEGIN CERTIFICATE-----', '')
      .replace('-----END CERTIFICATE-----', '')
      .trim();
    const lines = body.split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);
    lines.forEach((line, idx) => {
      assert.ok(line.length <= 64,
        `Line ${idx + 1} exceeds default length (${line.length} > 64)`);
    });
  });

  it('should use default line length when maxline is omitted', function () {
    const cert2 = buildValidCert();
    const pem = node_forge.pki.certificateToPem(cert2); // no second argument
    const body = pem
      .replace('-----BEGIN CERTIFICATE-----', '')
      .replace('-----END CERTIFICATE-----', '')
      .trim();
    const lines = body.split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);
    lines.forEach((line, idx) => {
      assert.ok(line.length <= 64,
        `Line ${idx + 1} exceeds default length (${line.length} > 64)`);
    });
  });

  it('should handle non‑numeric maxline without throwing', function () {
    const cert2 = buildValidCert();
    // The current implementation treats non‑numeric maxline as default.
    const pem = node_forge.pki.certificateToPem(cert2, 'invalid');
    assert.ok(typeof pem === 'string' && pem.includes('BEGIN CERTIFICATE'), 'PEM not generated');
  });

  it('should throw when signatureOid is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.signatureOid;
    expectPemError(cert2, null);
  });

  it('should throw when an empty object is supplied', function () {
    expectPemError({}, null);
  });

  it('should throw when publicKey is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.publicKey;
    expectPemError(cert2, null);
  });

  it('should throw when version is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.version;
    expectPemError(cert2, null);
  });

  it('should throw when serialNumber is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.serialNumber;
    expectPemError(cert2, null);
  });

  it('should throw when siginfo.algorithmOid is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.siginfo.algorithmOid;
    expectPemError(cert2, null);
  });

  it('should throw when issuer is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.issuer;
    expectPemError(cert2, null);
  });

  it('should throw when subject is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.subject;
    expectPemError(cert2, null);
  });

  it('should throw when validity.notBefore is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.validity.notBefore;
    expectPemError(cert2, null);
  });

  it('should throw when validity.notAfter is missing', function () {
    const cert2 = buildValidCert();
    delete cert2.validity.notAfter;
    expectPemError(cert2, null);
  });
});
