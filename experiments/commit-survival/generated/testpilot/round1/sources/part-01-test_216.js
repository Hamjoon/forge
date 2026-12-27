let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.certificateFromPem', function(done) {
        // Create a small RSA key pair (512‑bit is enough for a quick test)
        const keys = node_forge.pki.rsa.generateKeyPair(512);

        // Build a self‑signed certificate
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

        // Convert the certificate to PEM format (no external files)
        const pem = node_forge.pki.certificateToPem(cert);

        // ----- 1. Parse without computing a hash -----
        const parsed = node_forge.pki.certificateFromPem(pem);
        // Verify that key fields survived the round‑trip
        assert.strictEqual(parsed.serialNumber, cert.serialNumber, 'serialNumber should match');
        assert.strictEqual(
            parsed.subject.getField('CN').value,
            'example.org',
            'subject CN should match'
        );

        // ----- 2. Parse while requesting hash computation -----
        const parsedWithHash = node_forge.pki.certificateFromPem(pem, true);
        // When computeHash is true, Forge adds fingerprint properties (e.g., sha1)
        assert.ok(parsedWithHash.sha1, 'sha1 fingerprint should be present when computeHash is true');

        done();
    });
});