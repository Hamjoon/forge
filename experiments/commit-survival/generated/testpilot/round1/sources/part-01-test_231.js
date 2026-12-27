let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.createCertificate', function(done) {
        // Create a new certificate
        const cert = node_forge.pki.createCertificate();

        // Basic sanity checks
        assert(cert, 'Certificate object should be created');
        assert(typeof cert === 'object', 'Certificate should be an object');

        // Set required fields
        cert.serialNumber = '01';
        const now = new Date();
        cert.validity.notBefore = now;
        cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 year

        // Generate a temporary RSA key pair (small size for speed in tests)
        const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
        cert.publicKey = keys.publicKey;

        // Set subject and issuer (self‑signed)
        const attrs = [{ name: 'commonName', value: 'example.org' }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);

        // Self‑sign the certificate
        cert.sign(keys.privateKey);

        // Convert to PEM and verify the PEM format
        const pem = node_forge.pki.certificateToPem(cert);
        assert(pem.includes('BEGIN CERTIFICATE'), 'PEM should contain BEGIN CERTIFICATE');
        assert(pem.includes('END CERTIFICATE'), 'PEM should contain END CERTIFICATE');

        // Parse the PEM back to a certificate and compare a key property
        const parsedCert = node_forge.pki.certificateFromPem(pem);
        assert.strictEqual(parsedCert.serialNumber, cert.serialNumber, 'Serial numbers should match after PEM round‑trip');

        done();
    });
});