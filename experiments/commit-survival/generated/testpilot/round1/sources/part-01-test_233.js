let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.createCertificate', function(done) {
    // generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair(512);

    // create a certificate and set required fields
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

    // set subject and issuer (self‑signed)
    const attrs = [
      { name: 'commonName', value: 'example.org' },
      { name: 'countryName', value: 'US' }
    ];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // add a subjectKeyIdentifier extension
    const skiBytes = cert.generateSubjectKeyIdentifier().getBytes();
    const skiHex = node_forge.util.bytesToHex(skiBytes);
    cert.setExtensions([{
      name: 'subjectKeyIdentifier',
      id: node_forge.pki.oids.subjectKeyIdentifier,
      critical: false,
      subjectKeyIdentifier: skiHex
    }]);

    // sign the certificate (self‑signed)
    cert.sign(keys.privateKey);

    // ----- basic property checks -----
    assert.strictEqual(cert.version, 0x02, 'default version should be 2');
    assert.strictEqual(cert.serialNumber, '01', 'serialNumber should be set');
    assert.ok(cert.signature, 'certificate should have a signature');
    assert.ok(cert.signatureOid, 'signature OID should be set');

    // ----- extension handling -----
    const ext = cert.getExtension('subjectKeyIdentifier');
    assert.ok(ext, 'subjectKeyIdentifier extension should be retrievable');
    assert.strictEqual(ext.id, node_forge.pki.oids.subjectKeyIdentifier);
    assert.strictEqual(ext.subjectKeyIdentifier, skiHex);
    assert.strictEqual(cert.verifySubjectKeyIdentifier(), true,
      'subjectKeyIdentifier should verify against the public key');

    // ----- issuer / subject relationship -----
    assert.strictEqual(cert.isIssuer(cert), true,
      'self‑signed cert should be its own issuer');
    assert.strictEqual(cert.issued(cert), true,
      'self‑signed cert should issue itself');

    // ----- verification of self‑signed certificate -----
    const verified = cert.verify(cert);
    assert.strictEqual(verified, true, 'self‑signed certificate should verify');

    done();
  });
});