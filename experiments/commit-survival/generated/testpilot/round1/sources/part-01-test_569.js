let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  // the default 2000 ms timeout is plenty for this synchronous test
  it('test node-forge.pkcs7.messageToPem', function () {
    // generate a small RSA keypair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // create a self‑signed certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    const now = new Date();
    cert.validity.notBefore = new Date(now.getTime() - 60000);
    cert.validity.notAfter = new Date(now.getTime() + 60000);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // create a signed PKCS#7 message
    const p7 = node_forge.pkcs7.createSignedData();
    p7.content = node_forge.util.createBuffer('Hello world', 'utf8');
    p7.addCertificate(cert);
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256,
    });
    p7.sign();

    // Convert to PEM with default line length
    const pemDefault = node_forge.pkcs7.messageToPem(p7);
    // Convert to PEM with a custom max line length (e.g., 64)
    const maxLine = 64;
    const pemCustom = node_forge.pkcs7.messageToPem(p7, maxLine);

    // Basic PEM format checks
    assert.ok(
      pemDefault.startsWith('-----BEGIN PKCS7-----'),
      'Default PEM should start with header'
    );
    assert.ok(
      pemDefault.trim().endsWith('-----END PKCS7-----'),
      'Default PEM should end with footer'
    );

    // Ensure the custom PEM respects the max line length
    const lines = pemCustom.spl    })
})