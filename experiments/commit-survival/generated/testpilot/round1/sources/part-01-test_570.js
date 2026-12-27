let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pkcs7.messageToPem', function () {
    // ----- Create a self‑signed certificate (no external files needed) -----
    const pki = node_forge.pki;
    const keys = pki.rsa.generateKeyPair(512);               // small key for speed
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey);

    // ----- Build a simple PKCS#7 signed‑data message -----
    const p7 = node_forge.pkcs7.createSignedData();
    p7.content = node_forge.util.createBuffer('Hello World', 'utf8');
    p7.addCertificate(cert);
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256
    });
    p7.sign();

    // ----- Convert to PEM using the default line length -----
    const pemDefault = node_forge.pkcs7.messageToPem(p7);
    assert.ok(
      pemDefault.startsWith('-----BEGIN PKCS7-----'),
      'PEM should start with header'
    );
    assert.ok(
      pemDefault.includes('-----END PKCS7-----'),
      'PEM should end with footer'
    );

    // ----- Convert to PEM with a custom max line length (e.g., 10 characters) -----
    const maxLine = 10;
    const pemCustom = node_forge.pkcs7.messageToPem(p7, maxLine);
    const lines = pemCustom.spl    })
})