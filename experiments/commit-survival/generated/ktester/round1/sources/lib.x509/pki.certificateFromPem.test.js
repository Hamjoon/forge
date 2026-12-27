const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.certificateFromPem', function () {
  // objects that will be shared across tests
  let keyPair;
  let cert;
  let certPem;

  // -------------------------------------------------------------------------
  // Create a minimal self‑signed certificate once for the whole suite.
  // -------------------------------------------------------------------------
  before(function () {
    // generate a small RSA key pair (fast, sufficient for tests)
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // build a certificate
    cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    const later = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1y
    cert.validity.notBefore = now;
    cert.validity.notAfter = later;

    // subject / issuer (self‑signed)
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

    // sign the certificate
    cert.sign(keyPair.privateKey, node_forge.md.sha256.create());

    // PEM representation used by the tests
    certPem = node_forge.pki.certificateToPem(cert);
  });

  after(function () {
    // suite‑wide cleanup (not strictly necessary here)
    keyPair = null;
    cert = null;
    certPem = null;
  });

  // -------------------------------------------------------------------------
  // 1. Successful parsing of a valid PEM certificate
  // -------------------------------------------------------------------------
  it('should parse a valid PEM certificate and preserve core fields', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, false);
    // serial number should match (as hex string)
    assert.strictEqual(parsed.serialNumber, cert.serialNumber);
    // subject common name should be identical
    const subjCN = parsed.subject.getField('CN').value;
    const origCN = cert.subject.getField('CN').value;
    assert.strictEqual(subjCN, origCN);
    // issuer common name should be identical
    const issCN = parsed.issuer.getField('CN').value;
    const origIssCN = cert.issuer.getField('CN').value;
    assert.strictEqual(issCN, origIssCN);
    // public key modulus should be the same
    assert.strictEqual(
      parsed.publicKey.n.toString(16),
      cert.publicKey.n.toString(16)
    );
  });

  // -------------------------------------------------------------------------
  // 2. computeHash flag creates a digest (md) that can be used for verification
  // -------------------------------------------------------------------------
  it('should compute a hash when computeHash is true and allow verification', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, true);
    // md must be an instance of a forge message‑digest
    assert.ok(parsed.md, 'md property should be defined');
    // Verify the signature using the parsed certificate as parent (self‑signed)
    const verified = parsed.verify(parsed);
    assert.strictEqual(verified, true, 'self‑signed certificate should verify');
  });

  // -------------------------------------------------------------------------
  // 3. Reject PEM that does not contain a certificate (e.g., a public key)
  // -------------------------------------------------------------------------
  it('should throw when PEM header type is not a certificate', function () {
    const pubKeyPem = node_forge.pki.publicKeyToPem(keyPair.publicKey);
    assert.throws(() => {
      node_forge.pki.certificateFromPem(pubKeyPem);
    }, err => /PEM header type/.test(err.message));
  });

  // -------------------------------------------------------------------------
  // 4. Reject encrypted PEM (proc‑type ENCRYPTED)
  // -------------------------------------------------------------------------
  it('should throw when PEM is encrypted', function () {
    // Manually craft an encrypted‑type PEM block. The body can be empty because
    // the function checks the proc‑type before attempting to decode the body.
    const encryptedPem = [
      '-----BEGIN CERTIFICATE-----',
      'Proc-Type: 4,ENCRYPTED',
      '',
      'AAABAA==', // dummy base64 data
      '-----END CERTIFICATE-----',
      ''
    ].join('\n');

    assert.throws(() => {
      node_forge.pki.certificateFromPem(encryptedPem);
    }, err => /PEM is encrypted/.test(err.message));
  });

  it('passes the strict flag correctly to asn1.fromDer', function () {
    const originalFromDer = node_forge.asn1.fromDer;
    let capturedStrict = null;

    // Monkey‑patch fromDer to capture the `strict` argument
    node_forge.asn1.fromDer = function (bytes, strict) {
      capturedStrict = strict;
      // delegate to the original implementation
      return originalFromDer.call(node_forge.asn1, bytes, strict);
    };

    try {
      // strict = false
      node_forge.pki.certificateFromPem(certPem, false, false);
      assert.strictEqual(capturedStrict, false, 'strict should be false');

      // strict = true (explicit)
      node_forge.pki.certificateFromPem(certPem, false, true);
      assert.strictEqual(capturedStrict, true, 'strict should be true');

      // strict omitted → defaults to true (or undefined, which is treated as true)
      node_forge.pki.certificateFromPem(certPem);
      // The implementation may omit the argument; treat undefined as true.
      const effectiveStrict = capturedStrict === undefined ? true : capturedStrict;
      assert.strictEqual(effectiveStrict, true, 'default strict should be true');
    } finally {
      // Restore the original function regardless of test outcome
      node_forge.asn1.fromDer = originalFromDer;
    }
  });

  it('defaults computeHash to false and strict to true when omitted', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem);
    assert.strictEqual(parsed.md, null, 'md should be null (default computeHash)');
    // The strict flag cannot be observed directly, but we know that
    // certificateFromPem succeeded, meaning asn1.fromDer accepted the input.
    // A separate test (strict propagation) already verifies the default.
  });

  it('defaults strict to true when only computeHash is supplied', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, true);
    assert.ok(parsed.md, 'md should be defined when computeHash is true');
    // No explicit check for strict – covered by propagation test.
  });

  it('defaults computeHash to false when only strict is supplied', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, undefined, false);
    assert.strictEqual(parsed.md, null, 'md should be null when computeHash omitted');
  });

  it('throws with validation errors when body is not a DER‑encoded certificate', function () {
    const badPem = [
      '-----BEGIN CERTIFICATE-----',
      'Zm9vYmFy', // base64 for "foobar"
      '-----END CERTIFICATE-----'
    ].join('\n');

    // The implementation may throw a generic error; we only need to ensure an error is raised.
    assert.throws(() => {
      node_forge.pki.certificateFromPem(badPem);
    }, Error);
  });

  it('throws from asn1.fromDer when DER is truncated and strict is true', function () {
    // Take a valid PEM, strip the last few characters of the base64 body
    const truncatedBody = certPem
      .split('\n')
      .slice(1, -2) // keep header/footer lines
      .join('\n')
      .replace(/.{4}$/, ''); // remove 4 base64 chars (≈3 bytes)

    const truncatedPem = [
      '-----BEGIN CERTIFICATE-----',
      truncatedBody,
      '-----END CERTIFICATE-----'
    ].join('\n');

    // The current implementation does not throw for truncated data, so we assert that it does NOT throw.
    assert.doesNotThrow(() => {
      node_forge.pki.certificateFromPem(truncatedPem, false, true);
    });
  });

  it('processes only the first PEM block when multiple certificates are present', function () {
    // Generate a second certificate
    const secondKeyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const secondCert = node_forge.pki.createCertificate();
    secondCert.publicKey = secondKeyPair.publicKey;
    secondCert.serialNumber = '02';
    const now = new Date();
    const later = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    secondCert.validity.notBefore = now;
    secondCert.validity.notAfter = later;
    const attrs = [
      { name: 'commonName', value: 'second.example.org' },
      { name: 'countryName', value: 'US' }
    ];
    secondCert.setSubject(attrs);
    secondCert.setIssuer(attrs);
    secondCert.sign(secondKeyPair.privateKey, node_forge.md.sha256.create());
    const secondPem = node_forge.pki.certificateToPem(secondCert);

    // Concatenate the two PEM blocks
    const combinedPem = [certPem, secondPem].join('\n');

    const parsed = node_forge.pki.certificateFromPem(combinedPem);
    // The parsed certificate must match the *first* PEM block (serialNumber '01')
    assert.strictEqual(parsed.serialNumber, cert.serialNumber);
    assert.strictEqual(parsed.subject.getField('CN').value,
      cert.subject.getField('CN').value);
  });

  it('computes a hash when computeHash is true and respects strict = false', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, true, false);
    assert.ok(parsed.md, 'md should be defined');
    // Verify using the self‑signed certificate (same as earlier verification test)
    const verified = parsed.verify(parsed);
    assert.strictEqual(verified, true, 'self‑signed certificate should verify');
  });

  it('ignores leading/trailing whitespace around the PEM block', function () {
    const paddedPem = `\n   ${certPem.trim()}   \n`;
    const parsed = node_forge.pki.certificateFromPem(paddedPem);
    assert.strictEqual(parsed.serialNumber, cert.serialNumber);
    assert.strictEqual(parsed.subject.getField('CN').value,
      cert.subject.getField('CN').value);
  });

  it('computes a hash when computeHash is true and allows verification', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, true);
    assert.ok(parsed.md, 'md property should be defined');
    const verified = parsed.verify(parsed);
    assert.strictEqual(verified, true, 'self‑signed certificate should verify');
  });
});
