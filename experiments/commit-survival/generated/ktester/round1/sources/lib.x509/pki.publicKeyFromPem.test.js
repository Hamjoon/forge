const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyFromPem', function () {
  // RSA key pair that will be reused by the tests
  let keypair;
  let publicPem;
  let rsaPublicPem;

  /**
   * Generate a small RSA key pair once for the whole suite.
   * 512‑bit keys are sufficient for unit‑test speed while still
   * producing a valid PEM structure.
   */
  before(function () {
    // generateKeyPair is synchronous when a small bit size is used
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    publicPem = node_forge.pki.publicKeyToPem(keypair.publicKey);
    rsaPublicPem = node_forge.pki.publicKeyToRSAPublicKeyPem(keypair.publicKey);
  });

  after(function () {
    // Clean up references (helpful for long‑running test runs)
    keypair = null;
    publicPem = null;
    rsaPublicPem = null;
  });

  it('should correctly parse a PEM encoded PUBLIC KEY', function () {
    const parsedKey = node_forge.pki.publicKeyFromPem(publicPem);
    // Compare modulus (n) and exponent (e) – both are big integers
    assert.strictEqual(
      parsedKey.n.toString(16),
      keypair.publicKey.n.toString(16),
      'Modulus does not match'
    );
    assert.strictEqual(
      parsedKey.e.toString(16),
      keypair.publicKey.e.toString(16),
      'Exponent does not match'
    );
  });

  it('should correctly parse a PEM encoded RSA PUBLIC KEY', function () {
    const parsedKey = node_forge.pki.publicKeyFromPem(rsaPublicPem);
    assert.strictEqual(
      parsedKey.n.toString(16),
      keypair.publicKey.n.toString(16),
      'Modulus does not match for RSA PUBLIC KEY'
    );
    assert.strictEqual(
      parsedKey.e.toString(16),
      keypair.publicKey.e.toString(16),
      'Exponent does not match for RSA PUBLIC KEY'
    );
  });

  it('should throw an error when PEM header type is not PUBLIC KEY', function () {
    // Create a self‑signed certificate (type CERTIFICATE) using the same key pair
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keypair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date(Date.now() + 86400000); // +1 day
    cert.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    cert.setIssuer(cert.subject);
    cert.sign(keypair.privateKey);
    const certPem = node_forge.pki.certificateToPem(cert);

    // Attempt to treat the certificate PEM as a public key PEM
    assert.throws(
      () => node_forge.pki.publicKeyFromPem(certPem),
      err => {
        // The function should throw a generic Error with a `headerType` property
        return err instanceof Error &&
               err.message.includes('PEM header type is not "PUBLIC KEY"') &&
               err.headerType === 'CERTIFICATE';
      },
      'Expected an error indicating an invalid PEM header type'
    );
  });

  it('should throw an error when PEM is marked as encrypted', function () {
    // Manually craft an encrypted PEM block. The body can be any valid base64.
    const encryptedPem = [
      '-----BEGIN PUBLIC KEY-----',
      'Proc-Type: 4,ENCRYPTED',
      '',
      'AA==', // base64 for a single zero byte – sufficient for the test
      '-----END PUBLIC KEY-----',
      ''
    ].join('\n');

    assert.throws(
      () => node_forge.pki.publicKeyFromPem(encryptedPem),
      err => {
        return err instanceof Error &&
               err.message.includes('PEM is encrypted');
      },
      'Expected an error indicating the PEM is encrypted'
    );
  });
});
