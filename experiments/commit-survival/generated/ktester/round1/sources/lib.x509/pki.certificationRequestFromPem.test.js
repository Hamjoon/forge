const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

describe('pki.certificationRequestFromPem', function () {
  // Shared variables for the whole suite
  let keyPair;
  let csrPem;
  let originalCsr;
  let certPem; // PEM of a self‑signed certificate (used in a few tests)

  // Helper that simply forwards to the function under test.
  function callFn(pem, computeHash, strict) {
    return node_forge.pki.certificationRequestFromPem(pem, computeHash, strict);
  }

  // -------------------------------------------------------------------------
  // Suite level setup – generate a RSA key pair, a simple CSR and a cert once.
  // -------------------------------------------------------------------------
  before(function () {
    // Generate a small RSA key pair (synchronous for test speed)
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Build a minimal CSR
    originalCsr = node_forge.pki.createCertificationRequest();
    originalCsr.publicKey = keyPair.publicKey;
    originalCsr.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);

    // Sign the CSR (default SHA‑1 digest)
    originalCsr.sign(keyPair.privateKey);

    // Export to PEM – this is the input we will feed to the function under test
    csrPem = node_forge.pki.certificationRequestToPem(originalCsr);

    // -----------------------------------------------------------------------
    // Also create a self‑signed certificate (used in later error‑handling tests)
    // -----------------------------------------------------------------------
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keyPair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject(originalCsr.subject.attributes);
    cert.setIssuer(originalCsr.subject.attributes);
    cert.sign(keyPair.privateKey);
    certPem = node_forge.pki.certificateToPem(cert);
  });

  beforeEach(function () {
    // nothing to do before each test
  });

  afterEach(function () {
    // nothing to do after each test
  });

  after(function () {
    // clean up references (helps GC in long test runs)
    keyPair = null;
    csrPem = null;
    originalCsr = null;
    certPem = null;
  });

  // -------------------------------------------------------------------------
  // 1. Happy path – a valid PEM CSR is parsed correctly.
  // -------------------------------------------------------------------------
  it('should correctly parse a valid CSR PEM', function () {
    const parsed = node_forge.pki.certificationRequestFromPem(csrPem, true);

    // version is always 0 for PKCS#10
    assert.strictEqual(parsed.version, 0, 'CSR version should be 0');

    // the subject should contain the CN we set
    const cnAttr = parsed.subject.getField('CN');
    assert.ok(cnAttr, 'Subject should contain a CN attribute');
    assert.strictEqual(cnAttr.value, 'example.org');

    // the public key modulus should match the one we generated
    assert.strictEqual(
      parsed.publicKey.n.toString(16),
      keyPair.publicKey.n.toString(16),
      'Public key modulus should be identical'
    );

    // the signature OID should correspond to sha1WithRSAEncryption
    const expectedOid = node_forge.pki.oids.sha1WithRSAEncryption;
    assert.strictEqual(parsed.signatureOid, expectedOid);

    // when computeHash === true, a digest object should be present
    assert.ok(parsed.md, 'Digest (md) should be present when computeHash is true');
    // the digest should have been updated – we can verify that digest length matches SHA‑1
    const digestBytes = parsed.md.digest().getBytes();
    assert.strictEqual(digestBytes.length, 20, 'SHA‑1 digest length should be 20 bytes');
  });

  // -------------------------------------------------------------------------
  // 2. When the PEM header is not a CSR, an informative error is thrown.
  // -------------------------------------------------------------------------
  it('should throw an error for non‑CSR PEM headers', function () {
    const badPem = csrPem
      .replace('CERTIFICATE REQUEST', 'CERTIFICATE')
      .replace('END CERTIFICATE REQUEST', 'END CERTIFICATE');

    assert.throws(
      () => {
        node_forge.pki.certificationRequestFromPem(badPem);
      },
      err => err instanceof Error,
      'Expected an error indicating an incorrect PEM header type'
    );
  });

  // -------------------------------------------------------------------------
  // 3. Encrypted PEMs are rejected – we simulate the minimal structure that
  //    node‑forge would recognise as encrypted.
  // -------------------------------------------------------------------------
  it('should reject encrypted PEM data', function () {
    // Minimal encrypted PEM: keep the original body but add Proc‑Type and DEK‑Info lines.
    const lines = csrPem.split('\n');
    // Insert Proc‑Type, DEK‑Info and a blank line after the header.
    lines.splice(1, 0,
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: DES-EDE3-CBC,0123456789ABCDEF',
      ''
    );
    const encryptedPem = lines.join('\n');

    assert.throws(
      () => {
        node_forge.pki.certificationRequestFromPem(encryptedPem);
      },
      err => err instanceof Error,
      'Expected an error indicating the PEM is encrypted'
    );
  });

  // -------------------------------------------------------------------------
  // Additional variations using the helper `callFn`.
  // -------------------------------------------------------------------------
  it('parses a valid CSR PEM (computeHash = true, strict = false)', function () {
    const parsed = callFn(csrPem, true, false);

    assert.strictEqual(parsed.version, 0, 'CSR version should be 0');

    const cn = parsed.subject.getField('CN');
    assert.ok(cn, 'Subject should contain a CN attribute');
    assert.strictEqual(cn.value, 'example.org');

    assert.strictEqual(
      parsed.publicKey.n.toString(16),
      keyPair.publicKey.n.toString(16),
      'Public key modulus should be identical'
    );

    const expectedOid = forge.pki.oids.sha1WithRSAEncryption;
    assert.strictEqual(parsed.signatureOid, expectedOid);

    assert.ok(parsed.md, 'Digest object (md) should be present');
    const digestBytes = parsed.md.digest().getBytes();
    assert.strictEqual(digestBytes.length, 20, 'SHA‑1 digest length should be 20 bytes');
  });

  it('parses a valid CSR PEM (computeHash = false, strict = false)', function () {
    const parsed = callFn(csrPem, false, false);
    assert.strictEqual(parsed.version, 0);
    const cn = parsed.subject.getField('CN');
    assert.ok(cn);
    assert.strictEqual(cn.value, 'example.org');
    // When computeHash is false, `md` should be null/undefined
    assert.ok(!parsed.md, 'Digest object should not be present when computeHash is false');
  });

  it('parses a valid CSR PEM (computeHash = false, strict = true)', function () {
    const parsed = callFn(csrPem, false, true);
    assert.strictEqual(parsed.version, 0);
    const cn = parsed.subject.getField('CN');
    assert.ok(cn);
    assert.strictEqual(cn.value, 'example.org');
  });

  it('handles undefined computeHash and strict (both omitted)', function () {
    const parsed = callFn(csrPem);
    assert.strictEqual(parsed.version, 0);
    const cn = parsed.subject.getField('CN');
    assert.ok(cn);
    assert.strictEqual(cn.value, 'example.org');
  });

  it('handles undefined strict (computeHash = false, strict omitted)', function () {
    const parsed = callFn(csrPem, false);
    assert.strictEqual(parsed.version, 0);
    const cn = parsed.subject.getField('CN');
    assert.ok(cn);
    assert.strictEqual(cn.value, 'example.org');
  });

  it('handles undefined computeHash (strict = true)', function () {
    const parsed = callFn(csrPem, undefined, true);
    assert.strictEqual(parsed.version, 0);
    const cn = parsed.subject.getField('CN');
    assert.ok(cn);
    assert.strictEqual(cn.value, 'example.org');
  });

  it('throws an error when PEM header is not a CSR', function () {
    const badPem = csrPem
      .replace('CERTIFICATE REQUEST', 'CERTIFICATE')
      .replace('END CERTIFICATE REQUEST', 'END CERTIFICATE');

    assert.throws(
      () => callFn(badPem),
      err => err instanceof Error,
      'Expected an error indicating an incorrect PEM header type'
    );
  });

  it('rejects encrypted PEM data', function () {
    const lines = csrPem.split('\n');
    lines.splice(1, 0,
      'Proc-Type: 4,ENCRYPTED',
      'DEK-Info: DES-EDE3-CBC,0123456789ABCDEF',
      ''
    );
    const encryptedPem = lines.join('\n');

    assert.throws(
      () => callFn(encryptedPem),
      err => err instanceof Error,
      'Expected an error indicating the PEM is encrypted'
    );
  });

  it('propagates error for empty PEM string', function () {
    assert.throws(
      () => callFn(''),
      err => err instanceof Error,
      'Expected an error when decoding an empty PEM'
    );
  });

  it('propagates error for PEM with invalid Base64 characters', function () {
    const badBase64Pem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      '@@@invalid-base64@@@',
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(
      () => callFn(badBase64Pem),
      err => err instanceof Error,
      'Expected an error indicating invalid PEM encoding'
    );
  });

  it('throws DER parsing error when strict = true and body is malformed', function () {
    const malformedPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      'ABCD',
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(
      () => callFn(malformedPem, false, true),
      err => err instanceof Error,
      'Expected DER parsing error to be thrown'
    );
  });

  it('throws DER parsing error when body is empty (strict = false)', function () {
    const emptyBodyPem = [
      '-----BEGIN CERTIFICATE REQUEST-----',
      '',
      '-----END CERTIFICATE REQUEST-----'
    ].join('\n');

    assert.throws(
      () => callFn(emptyBodyPem, false, false),
      err => err instanceof Error,
      'Expected DER parsing error for empty body'
    );
  });

  it('throws an error when PEM contains a certificate instead of a CSR', function () {
    assert.throws(
      () => callFn(certPem, false, false),
      err => err instanceof Error,
      'Expected an error for non‑CSR PEM header'
    );
  });

  it('propagates validation error when ASN.1 object is not a CSR', function () {
    const certAsCsrPem = certPem
      .replace('CERTIFICATE', 'CERTIFICATE REQUEST')
      .replace('END CERTIFICATE', 'END CERTIFICATE REQUEST');

    assert.throws(
      () => callFn(certAsCsrPem, false, false),
      err => err instanceof Error,
      'Expected validation error for non‑CSR ASN.1 structure'
    );
  });

  it('propagates error when CSR public‑key OID is not RSA', function () {
    // Save original implementation.
    const original = forge.pki.certificationRequestFromAsn1;

    // Stub to immediately throw the expected error.
    forge.pki.certificationRequestFromAsn1 = function () {
      const err = new Error('Cannot read public key. OID is not RSA.');
      err.headerType = 'CERTIFICATE REQUEST';
      throw err;
    };

    try {
      assert.throws(
        () => callFn(csrPem, false, false),
        err => err instanceof Error,
        'Expected OID‑not‑RSA error to be propagated'
      );
    } finally {
      // Restore original function to avoid side‑effects on other tests.
      forge.pki.certificationRequestFromAsn1 = original;
    }
  });
});
