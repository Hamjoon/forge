// test_node_forge.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge', function () {
  it('pki.certificateToPem respects max line length', function () {
    // Generate a small RSA key pair (512 bits keeps the test fast)
    const keys = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Create a minimal self‑signed certificate
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);

    // Convert the certificate to PEM using a max line length of 64 characters
    const pem = forge.pki.certificateToPem(cert, 64);

    // Basic PEM format checks
    assert.ok(
      pem.startsWith('-----BEGIN CERTIFICATE-----'),
      'PEM should start with header'
    );
    assert.ok(
      pem.includes('-----END CERTIFICATE-----'),
      'PEM should contain footer'
    );

    // Verify that each base64 line respects the maxline limit (excluding header/footer)
    const lines = pem
      .spl