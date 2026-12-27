const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.encryptedPrivateKeyFromPem', function () {
  // RSA keypair that will be used for the tests
  let keypair;
  const password = 'test‑password';

  // -------------------------------------------------------------------------
  // Helper to generate a fresh ENCRYPTED PRIVATE KEY PEM (PKCS#8) for reuse in
  // several tests. The function is defined after the keypair is generated.
  // -------------------------------------------------------------------------
  function freshEncryptedPem() {
    // The keypair is guaranteed to be set by the time this helper is called
    // because all tests that use it run after the `before` hook.
    return node_forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      password,
      { algorithm: 'aes128' } // non‑legacy PKCS#8 encryption
    );
  }

  // -------------------------------------------------------------------------
  // Generate a small RSA keypair once before the suite runs.
  // -------------------------------------------------------------------------
  before(function (done) {
    // 512‑bit keys are fast and sufficient for unit‑test purposes.
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, kp) {
      if (err) return done(err);
      keypair = kp;
      done();
    });
  });

  // -------------------------------------------------------------------------
  // 1. Successful conversion of a valid ENCRYPTED PRIVATE KEY PEM.
  // -------------------------------------------------------------------------
  it('should convert a valid encrypted private key PEM to an ASN.1 object', function () {
    // Produce a PKCS#8 encrypted PEM (non‑legacy) using the generated keypair.
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      password,
      { algorithm: 'aes128' }
    );

    // Invoke the function under test.
    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);

    // Basic sanity checks – the result should be an ASN.1 SEQUENCE.
    assert.ok(asn1Obj, 'Result should be truthy');
    assert.strictEqual(
      asn1Obj.type,
      node_forge.asn1.Type.SEQUENCE,
      'Result should be an ASN.1 SEQUENCE'
    );
    // The outer sequence must contain exactly two children:
    //   0 – encryptionAlgorithm, 1 – encryptedData
    assert.strictEqual(
      asn1Obj.value.length,
      2,
      'EncryptedPrivateKeyInfo should have two children'
    );
  });

  // -------------------------------------------------------------------------
  // 2. Error when PEM header type is not "ENCRYPTED PRIVATE KEY".
  // -------------------------------------------------------------------------
  it('should throw an error for a PEM that is not an encrypted private key', function () {
    // Produce an unencrypted PKCS#8 private key PEM.
    const unencryptedPem = node_forge.pki.privateKeyToPem(keypair.privateKey);

    // The function is expected to throw.
    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(unencryptedPem),
      err => {
        // The implementation throws an Error whose message mentions the
        // expected header type. We only verify that behaviour.
        return (
          err instanceof Error &&
          /PEM header type/.test(err.message) &&
          /ENCRYPTED PRIVATE KEY/.test(err.message)
        );
      },
      'Expected an error when PEM header type is incorrect'
    );
  });

  // -------------------------------------------------------------------------
  // 3. Error when PEM is encrypted (legacy OpenSSL style).
  // -------------------------------------------------------------------------
  it('should throw an error for a legacy encrypted PEM (proc‑type ENCRYPTED)', function () {
    // Produce a legacy OpenSSL‑style encrypted PEM.
    const legacyPem = node_forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      password,
      { legacy: true, algorithm: 'aes128' }
    );

    // The function should reject this PEM because its header is not
    // "ENCRYPTED PRIVATE KEY".
    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(legacyPem),
      err => {
        return (
          err instanceof Error &&
          /PEM header type/.test(err.message) &&
          /ENCRYPTED PRIVATE KEY/.test(err.message)
        );
      },
      'Expected an error indicating that the PEM header is not ENCRYPTED PRIVATE KEY'
    );
  });

  // -------------------------------------------------------------------------
  // 4. Unknown headers should be ignored.
  // -------------------------------------------------------------------------
  it('should ignore unknown headers (e.g., Comment) and return ASN.1', function () {
    const encryptedPem = freshEncryptedPem();

    // Split into lines, trim any trailing newline, then drop the BEGIN/END lines.
    const lines = encryptedPem.trim().split('\n');
    const bodyLines = lines.slice(1, -1); // everything between BEGIN and END

    const commentPem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'Comment: test header',
      '',
      ...bodyLines,
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');

    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(commentPem);
    assert.ok(asn1Obj, 'Result should be truthy');
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
  });

  // -------------------------------------------------------------------------
  // 5. Proc‑Type CLEAR should be accepted.
  // -------------------------------------------------------------------------
  it('should accept a PEM with Proc‑Type CLEAR (not ENCRYPTED)', function () {
    const encryptedPem = freshEncryptedPem();

    // Extract the base64 body as above.
    const lines = encryptedPem.trim().split('\n');
    const bodyLines = lines.slice(1, -1);

    const clearPem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'Proc-Type: 4,CLEAR',
      '',
      ...bodyLines,
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');

    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(clearPem);
    assert.ok(asn1Obj);
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
  });

  // -------------------------------------------------------------------------
  // 6. Empty PEM string.
  // -------------------------------------------------------------------------
  it('should throw when PEM string is empty', function () {
    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(''),
      err => err instanceof TypeError || err instanceof Error,
      'Expected a TypeError or generic Error for empty PEM'
    );
  });

  // -------------------------------------------------------------------------
  // 7. Corrupted base64 body.
  // -------------------------------------------------------------------------
  it('should propagate DER parsing error for corrupted base64 body', function () {
    const badPem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      '@@@INVALIDBASE64@@@',
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(badPem),
      err => err instanceof Error,
      'Expected an error from asn1.fromDer due to invalid DER'
    );
  });

  // -------------------------------------------------------------------------
  // 8. Empty body.
  // -------------------------------------------------------------------------
  it('should throw when PEM has an empty body', function () {
    const emptyBodyPem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      '',
      '',
      '-----END ENCRYPTED PRIVATE KEY-----'
    ].join('\n');

    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(emptyBodyPem),
      err => err instanceof Error,
      'Expected an error from asn1.fromDer for empty body'
    );
  });

  // -------------------------------------------------------------------------
  // 9. Leading whitespace before the PEM header.
  // -------------------------------------------------------------------------
  it('should ignore leading whitespace before the PEM header', function () {
    const encryptedPem = freshEncryptedPem();
    const pemWithSpace = '\n\n  ' + encryptedPem; // prepend whitespace

    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(pemWithSpace);
    assert.ok(asn1Obj);
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
  });

  // -------------------------------------------------------------------------
  // 10. Decode only the first PEM block when multiple blocks are present.
  // -------------------------------------------------------------------------
  it('should decode only the first PEM block when multiple blocks are present', function () {
    const encryptedPem = freshEncryptedPem();
    const unencryptedPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    const multiPem = encryptedPem + '\n' + unencryptedPem;

    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(multiPem);
    assert.ok(asn1Obj);
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
  });

  // -------------------------------------------------------------------------
  // 11. First PEM block not ENCRYPTED PRIVATE KEY.
  // -------------------------------------------------------------------------
  it('should throw when the first PEM block is not ENCRYPTED PRIVATE KEY', function () {
    const encryptedPem = freshEncryptedPem();
    const unencryptedPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    const comboPem = unencryptedPem + '\n' + encryptedPem;

    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(comboPem),
      err => {
        return (
          err instanceof Error &&
          /PEM header type/.test(err.message) &&
          /ENCRYPTED PRIVATE KEY/.test(err.message)
        );
      },
      'Expected error for wrong first PEM block type'
    );
  });

  // -------------------------------------------------------------------------
  // 12. Null argument.
  // -------------------------------------------------------------------------
  it('should throw when PEM argument is null', function () {
    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(null),
      err => err instanceof TypeError || err instanceof Error,
      'Expected a TypeError for null input'
    );
  });

  // -------------------------------------------------------------------------
  // 13. Numeric argument.
  // -------------------------------------------------------------------------
  it('should throw when PEM argument is a number', function () {
    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(12345),
      err => err instanceof TypeError || err instanceof Error,
      'Expected a TypeError for numeric input'
    );
  });

  // -------------------------------------------------------------------------
  // 14. Missing END delimiter.
  // -------------------------------------------------------------------------
  it('should throw when END delimiter is missing', function () {
    const missingEndPem = [
      '-----BEGIN ENCRYPTED PRIVATE KEY-----',
      'MIIBvTBXBgkqhkiG9w0BBQ0wSjApBgkqhkiG9w0BBQwwHAQI6p5e5xM0ZL8CAggA'
      // no END line
    ].join('\n');

    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(missingEndPem),
      err => err instanceof Error,
      'Expected an error from forge.pem.decode for missing END delimiter'
    );
  });

  // -------------------------------------------------------------------------
  // 15. No delimiters at all.
  // -------------------------------------------------------------------------
  it('should throw when PEM delimiters are absent', function () {
    const rawBase64 = 'MIIBvTBXBgkqhkiG9w0BBQ0wSjApBgkqhkiG9w0BBQwwHAQI6p5e5xM0ZL8CAggA';

    assert.throws(
      () => node_forge.pki.encryptedPrivateKeyFromPem(rawBase64),
      err => err instanceof Error,
      'Expected an error from forge.pem.decode for missing delimiters'
    );
  });
});
