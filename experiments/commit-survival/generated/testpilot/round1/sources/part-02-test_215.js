let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificateToPem', function () {
    // generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // 1️⃣  Verify PEM header/footer and that it can be parsed back
    const pemDefault = node_forge.pki.certificateToPem(cert);
    assert.ok(
      pemDefault.startsWith('-----BEGIN CERTIFICATE-----'),
      'PEM should start with header'
    );
    assert.ok(
      pemDefault.trim().endsWith('-----END CERTIFICATE-----'),
      'PEM should end with footer'
    );

    // Decode the PEM back to a certificate and compare serial numbers
    const parsedCert = node_forge.pki.certificateFromPem(pemDefault);
    assert.strictEqual(
      parsedCert.serialNumber,
      cert.serialNumber,
      'Parsed cert should match original'
    );

    // 2️⃣  Test the maxline option – use a small line length to force wrapping
    const maxLine = 10;
    const pemWrapped = node_forge.pki.certificateToPem(cert, maxLine);

    // Split into lines, ignore the header/footer and any empty lines
    const lines = pemWrapped
      .spl    })
})