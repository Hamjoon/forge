const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.privateKeyFromPem', function () {
  // variables shared across tests
  let rsaKeyPair;
  let pkcs8Pem;   // PKCS#8 PRIVATE KEY PEM (header: PRIVATE KEY)
  let pkcs1Pem;   // PKCS#1 RSA PRIVATE KEY PEM (header: RSA PRIVATE KEY)
  let publicPem;  // PUBLIC KEY PEM
  let certPem;    // PEM with a different header (CERTIFICATE)

  before(function () {
    // generate a small RSA key pair (speed is not critical for the test)
    rsaKeyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // ----- PKCS#8 PRIVATE KEY PEM -----
    pkcs8Pem = node_forge.pki.privateKeyToPem(rsaKeyPair.privateKey); // header: PRIVATE KEY

    // ----- PKCS#1 RSA PRIVATE KEY PEM -----
    const pkcs1Asn1 = node_forge.pki.privateKeyToAsn1(rsaKeyPair.privateKey);
    const pkcs1Der = node_forge.asn1.toDer(pkcs1Asn1).getBytes();
    pkcs1Pem = node_forge.pem.encode({ type: 'RSA PRIVATE KEY', body: pkcs1Der });

    // ----- PUBLIC KEY PEM -----
    publicPem = node_forge.pki.publicKeyToPem(rsaKeyPair.publicKey);

    // create a dummy self‑signed certificate to obtain a PEM with a
    // non‑private‑key header
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = rsaKeyPair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(rsaKeyPair.privateKey);
    certPem = node_forge.pki.certificateToPem(cert);
  });

  after(function () {
    // Clean up references (help GC, not strictly required)
    rsaKeyPair = null;
    pkcs8Pem = null;
    pkcs1Pem = null;
    publicPem = null;
    certPem = null;
  });

  it('should correctly parse a valid RSA PRIVATE KEY PEM', function () {
    const parsedKey = node_forge.pki.privateKeyFromPem(pkcs1Pem);
    // Compare the essential components of the key
    assert.strictEqual(parsedKey.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
    assert.strictEqual(parsedKey.e.toString(16), rsaKeyPair.privateKey.e.toString(16));
    assert.strictEqual(parsedKey.d.toString(16), rsaKeyPair.privateKey.d.toString(16));
    // Ensure the key type matches (RSA)
    assert.strictEqual(parsedKey.type, rsaKeyPair.privateKey.type);
  });

  it('should correctly parse a valid PKCS#8 PRIVATE KEY PEM', function () {
    const parsed = node_forge.pki.privateKeyFromPem(pkcs8Pem);
    assert.strictEqual(parsed.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
    assert.strictEqual(parsed.e.toString(16), rsaKeyPair.privateKey.e.toString(16));
    assert.strictEqual(parsed.d.toString(16), rsaKeyPair.privateKey.d.toString(16));
  });

  it('should throw an error when PEM header is not a private key', function () {
    assert.throws(
      () => node_forge.pki.privateKeyFromPem(certPem),
      err => err instanceof Error &&
             err.message.includes('header type') &&
             err.headerType === 'CERTIFICATE',
      'Expected an error with a `headerType` property of "CERTIFICATE".'
    );
  });

  it('should handle an encrypted PEM gracefully (either throw or parse if library auto‑decrypts)', function () {
    // encrypt the private key with a password – this produces an ENCRYPTED PEM
    const password = 'test-password';
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(rsaKeyPair.privateKey, password);

    let parsedKey;
    let caughtError = null;
    try {
      parsedKey = node_forge.pki.privateKeyFromPem(encryptedPem);
    } catch (e) {
      caughtError = e;
    }

    if (caughtError) {
      // If the library throws, ensure the message mentions encryption
      assert.ok(/encrypted/i.test(caughtError.message), 'Error should indicate encrypted PEM');
    } else {
      // If the library auto‑decrypts, the resulting key should match the original
      assert.strictEqual(parsedKey.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
      assert.strictEqual(parsedKey.e.toString(16), rsaKeyPair.privateKey.e.toString(16));
      assert.strictEqual(parsedKey.d.toString(16), rsaKeyPair.privateKey.d.toString(16));
    }
  });

  it('should throw an error when PEM header is not a private key (PUBLIC KEY)', function () {
    assert.throws(
      () => node_forge.pki.privateKeyFromPem(publicPem),
      err => err instanceof Error &&
             err.message.includes('header type') &&
             err.headerType === 'PUBLIC KEY'
    );
  });

  it('should ignore a non‑encrypted Proc‑Type header and parse the key', function () {
    // prepend a harmless Proc‑Type line to a valid PKCS#8 PEM
    const procPem = pkcs8Pem.replace(
      /-----BEGIN PRIVATE KEY-----/,
      'Proc-Type: 4,DECRYPTED\n\n-----BEGIN PRIVATE KEY-----'
    );
    const parsed = node_forge.pki.privateKeyFromPem(procPem);
    assert.strictEqual(parsed.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
  });

  it('should trim leading/trailing whitespace and parse the key', function () {
    const paddedPem = `\n   ${pkcs8Pem}\n`;
    const parsed = node_forge.pki.privateKeyFromPem(paddedPem);
    assert.strictEqual(parsed.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
  });

  it('should use only the first PEM block when multiple blocks are present', function () {
    const concatenated = `${pkcs8Pem}\n${publicPem}`;
    const parsed = node_forge.pki.privateKeyFromPem(concatenated);
    assert.strictEqual(parsed.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
  });

  it('should propagate a decode error when PEM footer is missing (or still parse if tolerant)', function () {
    const brokenPem = pkcs8Pem.replace('-----END PRIVATE KEY-----', '');
    let parsedKey;
    let caughtError = null;
    try {
      parsedKey = node_forge.pki.privateKeyFromPem(brokenPem);
    } catch (e) {
      caughtError = e;
    }

    if (caughtError) {
      assert.ok(/decode PEM data/i.test(caughtError.message), 'Error should mention decode PEM data');
    } else {
      // If the implementation tolerates the missing footer, the key should still be correct
      assert.strictEqual(parsedKey.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
    }
  });

  it('should throw an error for an empty PEM body', function () {
    const emptyBodyPem = '-----BEGIN PRIVATE KEY-----\n-----END PRIVATE KEY-----';
    assert.throws(
      () => node_forge.pki.privateKeyFromPem(emptyBodyPem),
      err => err instanceof Error
    );
  });

  it('should throw an error when PEM body is not valid Base64/DER', function () {
    const badBase64Pem = '-----BEGIN PRIVATE KEY-----\nThisIsNotBase64EncodedDERData\n-----END PRIVATE KEY-----';
    assert.throws(
      () => node_forge.pki.privateKeyFromPem(badBase64Pem),
      err => err instanceof Error
    );
  });

  it('should throw an Error when called with null (any error type is acceptable)', function () {
    assert.throws(
      () => node_forge.pki.privateKeyFromPem(null),
      err => err instanceof Error
    );
  });

  it('should reject when the first PEM block has an unsupported header', function () {
    const mixedPem = `${publicPem}\n${pkcs8Pem}`;
    assert.throws(
      () => node_forge.pki.privateKeyFromPem(mixedPem),
      err => err instanceof Error &&
             err.message.includes('header type') &&
             err.headerType === 'PUBLIC KEY'
    );
  });

  it('should ignore an unknown Proc‑Type on an RSA PRIVATE KEY and parse it', function () {
    const unknownProcPem = pkcs1Pem.replace(
      /-----BEGIN RSA PRIVATE KEY-----/,
      'Proc-Type: 4,UNKNOWN\n\n-----BEGIN RSA PRIVATE KEY-----'
    );
    const parsed = node_forge.pki.privateKeyFromPem(unknownProcPem);
    assert.strictEqual(parsed.n.toString(16), rsaKeyPair.privateKey.n.toString(16));
  });
});
