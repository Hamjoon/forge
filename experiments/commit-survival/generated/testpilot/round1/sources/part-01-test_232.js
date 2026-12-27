let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.createCertificate', function(done) {
    // generate a temporary RSA key pair (synchronous for test simplicity)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // create a new certificate
    const cert = node_forge.pki.createCertificate();

    // set required fields
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

    // subject / issuer attributes (self‑signed)
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // add a simple extension
    cert.setExtensions([{
      name: 'basicConstraints',
      cA: true
    }]);

    // sign the certificate with the private key
    cert.sign(keys.privateKey);

    // basic sanity checks
    assert(cert.signature !== null, 'Certificate should have a signature');
    assert.strictEqual(cert.signatureOid, node_forge.pki.oids.sha1WithRSAEncryption,
      'Signature OID should correspond to SHA‑1 with RSA');

    // verify that the certificate verifies itself (self‑signed)
    assert.strictEqual(cert.verify(cert), true, 'Self‑signed certificate should verify');

    // test getExtension
    const ext = cert.getExtension('basicConstraints');
    assert(ext !== null, 'Extension should be retrievable');
    assert.strictEqual(ext.cA, true, 'basicConstraints.cA should be true');

    // test issuer/subject relationship helpers
    assert.strictEqual(cert.isIssuer(cert), true, 'Certificate should be its own issuer');
    assert.strictEqual(cert.issued(cert), true, 'Certificate should issue itself');

    done();
  });
});