let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.createCertificate', function(done) {
    // Generate a small RSA key pair (fast for tests)
    const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a new certificate
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';

    // Set validity period (1 year)
    const now = new Date();
    cert.validity.notBefore = now;
    cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    // Subject and issuer (self‑signed)
    const attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);

    // Sign the certificate with the private key
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // ---- Assertions ----
    // The returned object should be a Certificate instance
    assert.ok(cert instanceof node_forge.pki.Certificate, 'cert should be a Certificate');

    // Serial number should be set correctly
    assert.strictEqual(cert.serialNumber, '01');

    // Public key should match the generated one
    assert.strictEqual(cert.publicKey, keys.publicKey);

    // Self‑signed certificate should verify against itself
    const verified = cert.verify(cert);
    assert.ok(verified, 'self‑signed certificate should verify');

    done();
  });
});