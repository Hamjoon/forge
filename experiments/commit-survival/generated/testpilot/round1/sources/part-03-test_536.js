let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs7.createSignedData', function(done) {
    // ----- generate a self‑signed certificate & key pair -----
    const pki = node_forge.pki;
    const keys = pki.rsa.generateKeyPair(1024);
    const cert = pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.setExtensions([{ name: 'basicConstraints', cA: true }]);

    // NOTE: node‑forge does not expose a pki.signCertificate function.
    // The certificate object itself has a .sign() method.
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // ----- create PKCS#7 signed data -----
    const p7 = node_forge.pkcs7.createSignedData();
    p7.content = node_forge.util.createBuffer('Hello world', 'utf8');
    p7.addCertificate(cert);
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256,
      authenticatedAttributes: [
        {
          type: node_forge.pki.oids.contentType,
          value: node_forge.pki.oids.data
        },
        {
          type: node_forge.pki.oids.messageDigest // value auto‑populated
        },
        {
          type: node_forge.pki.oids.signingTime,
          value: new Date()
        }
      ]
    });
    p7.sign();

    // ----- export to PEM, re‑import and verify -----
    const pem = node_forge.pkcs7.messageToPem(p7);
    const p7FromPem = node_forge.pkcs7.messageFromPem(pem);
    const verified = p7FromPem.verify();

    assert.strictEqual(verified, true);
    done();
  });
});