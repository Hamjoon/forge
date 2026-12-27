let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.certificateToPem', function (done) {
    // give the test a larger timeout – key generation can be a bit slow
    this.timeout(10000);

    // generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create a minimal self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);

    // ----- default PEM conversion -----
    const pem = node_forge.pki.certificateToPem(cert);
    assert.ok(
      pem.startsWith('-----BEGIN CERTIFICATE-----'),
      'PEM should start with header'
    );
    assert.ok(
      pem.trim().endsWith('-----END CERTIFICATE-----'),
      'PEM should end with footer'
    );

    // ----- PEM conversion with custom max line length -----
    const maxLine = 10;
    const pemCustom = node_forge.pki.certificateToPem(cert, maxLine);
    const lines = pemCustom.spl    })
})