let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a more conventional variable name

describe('test node_forge', function() {
  it('test node-forge.pki.createCertificate', function(done) {
    // Generate a small RSA key pair (fast for tests)
    const keys = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a new certificate
    const cert = forge.pki.createCertificate();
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
    cert.sign(keys.privateKey, forge.md.sha256.create());

    // ---- Assertions ----
    // The returned object should be a Certificate‑like object
    // (node‑forge does not expose the constructor in a way that works with instanceof)
    assert.ok(cert && typeof cert === 'object', 'cert should be an object');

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