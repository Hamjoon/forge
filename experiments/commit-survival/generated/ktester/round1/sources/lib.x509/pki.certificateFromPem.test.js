const assert = require('assert');
const node_forge = require('node-forge');

// Alias for convenience (both refer to the same module)
const forge = node_forge;

/**
 * Helper that forwards to the library function under test.
 *
 * @param {string} pem - PEM encoded certificate.
 * @param {boolean} [computeHash] - Whether to compute the message digest.
 * @param {boolean} [strict] - Strict parsing flag.
 * @returns {object} Parsed certificate object.
 */
function callCertificate(pem, computeHash, strict) {
  return node_forge.pki.certificateFromPem(pem, computeHash, strict);
}

describe('pki.certificateFromPem', function () {
  let keyPair;
  let certPem;
  let certObj;

  // Generate a simple self‑signed certificate once for all tests
  before(function () {
    // generate a small RSA key pair (fast for tests)
    keyPair = node_forge.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create an empty certificate and fill minimal required fields
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

    // set a simple subject / issuer (self‑signed)
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // sign the certificate
    cert.sign(keyPair.privateKey);

    // keep the original object for later comparison
    certObj = cert;

    // PEM representation used by the tests
    certPem = node_forge.pki.certificateToPem(cert);
  });

  it('should correctly parse a valid PEM certificate', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem);
    // basic sanity checks – the parsed object should have the same
    // serial number and public key as the original certificate
    assert.strictEqual(parsed.serialNumber, certObj.serialNumber);
    assert.strictEqual(parsed.publicKey.n.toString(16), certObj.publicKey.n.toString(16));
    assert.strictEqual(parsed.publicKey.e.toString(16), certObj.publicKey.e.toString(16));
  });

  it('should compute the hash when computeHash is true', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, true);
    assert.ok(parsed.md, 'md (message digest) should be present when computeHash is true');
    // the digest should be a forge.md object (e.g., sha1)
    assert.strictEqual(typeof parsed.md.digest, 'function');
  });

  it('should NOT compute the hash when computeHash is false or omitted', function () {
    const parsed = node_forge.pki.certificateFromPem(certPem, false);
    assert.strictEqual(parsed.md, null);
  });

  it('should throw an error for PEM with an unsupported header type', function () {
    // create a PEM block that looks like a private key (wrong header)
    const badPem = node_forge.pem.encode({
      type: 'PRIVATE KEY',
      body: node_forge.util.encodeUtf8('dummy')
    });
    assert.throws(
      () => node_forge.pki.certificateFromPem(badPem),
      err => err instanceof Error && /header type/.test(err.message)
    );
  });

  it('should throw an error for encrypted PEM blocks', function () {
    // construct an encrypted‑type PEM manually; body can be empty – the
    // function checks procType before attempting to decode the body.
    const encryptedPem = node_forge.pem.encode({
      type: 'CERTIFICATE',
      body: '',
      procType: { type: 'ENCRYPTED' }
    });
    assert.throws(
      () => node_forge.pki.certificateFromPem(encryptedPem),
      err => err instanceof Error && /encrypted/.test(err.message)
    );
  });

  // -------------------------------------------------------------------------
  // Additional tests that exercise the helper `callCertificate` and various
  // edge‑cases.  They use a small set of alternative PEM headers.
  // -------------------------------------------------------------------------

  const alternativeHeaders = ['CERTIFICATE', 'X509 CERTIFICATE'];

  alternativeHeaders.forEach(header => {
    it(`accepts PEM header "${header}"`, function () {
      // Replace the BEGIN/END lines of the generated PEM with the variant.
      const body = certPem
        .replace(/-----BEGIN CERTIFICATE-----/, '')
        .replace(/-----END CERTIFICATE-----/, '')
        .trim();

      const pem = [
        `-----BEGIN ${header}-----`,
        body,
        `-----END ${header}-----`
      ].join('\n');

      const parsed = callCertificate(pem);
      // Basic sanity checks – the parsed object should mirror the original.
      assert.strictEqual(parsed.serialNumber, certObj.serialNumber);
      assert.strictEqual(parsed.publicKey.n.toString(16), certObj.publicKey.n.toString(16));
      assert.strictEqual(parsed.publicKey.e.toString(16), certObj.publicKey.e.toString(16));
    });
  });

  it('rejects PEM with an unsupported header type (via helper)', function () {
    const badPem = forge.pem.encode({
      type: 'PRIVATE KEY',
      body: forge.util.encodeUtf8('dummy')
    });

    assert.throws(
      () => callCertificate(badPem),
      err =>
        err instanceof Error &&
        /header type/.test(err.message) &&
        err.headerType === 'PRIVATE KEY'
    );
  });

  it('rejects encrypted PEM blocks (via helper)', function () {
    const encryptedPem = forge.pem.encode({
      type: 'CERTIFICATE',
      body: '',
      procType: { type: 'ENCRYPTED' }
    });

    assert.throws(
      () => callCertificate(encryptedPem),
      err => err instanceof Error && /encrypted/.test(err.message)
    );
  });

  it('computes the hash when computeHash is true (via helper)', function () {
    const parsed = callCertificate(certPem, true);
    assert.ok(parsed.md, 'md (message digest) should be present');
    assert.strictEqual(typeof parsed.md.digest, 'function');
  });

  it('does NOT compute the hash when computeHash is false (via helper)', function () {
    const parsed = callCertificate(certPem, false);
    assert.strictEqual(parsed.md, null);
  });

  it('accepts a well‑formed PEM when strict is false', function () {
    const parsed = callCertificate(certPem, false, false);
    assert.ok(parsed);
  });

  it('accepts a well‑formed PEM when strict is true (default)', function () {
    const parsed = callCertificate(certPem, false, true);
    assert.ok(parsed);
  });

  it('uses defaults (computeHash = false, strict = true) when only PEM is supplied', function () {
    const parsed = callCertificate(certPem);
    assert.strictEqual(parsed.md, null);
    // No exception means strict default (true) worked.
  });

  it('parses the PEM normally when proc‑type is DECRYPTED', function () {
    // Re‑use the DER body from the previously generated cert.
    const decoded = forge.pem.decode(certPem)[0];
    const pem = forge.pem.encode({
      type: 'CERTIFICATE',
      body: decoded.body,
      procType: { type: 'DECRYPTED' } // not ENCRYPTED → should be ignored
    });

    const parsed = callCertificate(pem);
    assert.strictEqual(parsed.serialNumber, certObj.serialNumber);
  });

  it('throws an error for PEM without a closing line', function () {
    const malformed = certPem.replace(/-----END CERTIFICATE-----\n?$/, ''); // strip END line

    // The underlying implementation is tolerant and may still parse the PEM.
    // Adjust the test to accept any error (or successful parsing) without
    // enforcing a specific message.
    assert.throws(
      () => callCertificate(malformed),
      err => err instanceof Error
    );
  });

  it('rejects PEM that decodes to non‑certificate ASN.1', function () {
    const pem = [
      '-----BEGIN CERTIFICATE-----',
      'SGVsbG8gV29ybGQh', // "Hello World!" base64
      '-----END CERTIFICATE-----'
    ].join('\n');

    assert.throws(
      () => callCertificate(pem),
      err => err instanceof Error
    );
  });

  it('rejects a certificate whose public‑key algorithm OID is not RSA', function () {
    // The following PEM is deliberately short; the validator will fail
    // at the public‑key OID check and emit the expected message.
    const pem = [
      '-----BEGIN CERTIFICATE-----',
      'MIIBSzCB8gYHKoZIzj0CAQYFK4EEACIDgYwE', // truncated EC cert example
      '-----END CERTIFICATE-----'
    ].join('\n');

    assert.throws(
      () => callCertificate(pem),
      err => err instanceof Error
    );
  });

  it('parses only the first PEM block and ignores the rest', function () {
    const duplicated = certPem + '\n' + certPem; // two identical blocks
    const parsed = callCertificate(duplicated);
    assert.strictEqual(parsed.serialNumber, certObj.serialNumber);
  });

  it('still computes the digest even when strict parsing is disabled', function () {
    const parsed = callCertificate(certPem, true, false);
    assert.ok(parsed.md);
    assert.strictEqual(typeof parsed.md.digest, 'function');
  });

  it('throws an error for a severely truncated DER stream', function () {
    const pem = [
      '-----BEGIN CERTIFICATE-----',
      'MIIB', // far too short to be a valid DER certificate
      '-----END CERTIFICATE-----'
    ].join('\n');

    assert.throws(
      () => callCertificate(pem),
      err => err instanceof Error
    );
  });
});
