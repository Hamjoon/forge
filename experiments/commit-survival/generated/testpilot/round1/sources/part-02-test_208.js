let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.pki.certificateToPem', function(done) {
        // Generate a small RSA key pair (512 bits is enough for a quick test)
        const keys = node_forge.pki.rsa.generateKeyPair(512);
        // Create a self‑signed certificate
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
        // Convert to PEM without maxline – should contain the standard header/footer
        const pem = node_forge.pki.certificateToPem(cert);
        assert.ok(pem.startsWith('-----BEGIN CERTIFICATE-----'), 'PEM should start with header');
        assert.ok(pem.includes('-----END CERTIFICATE-----'), 'PEM should contain footer');
        // Convert to PEM with a max line length of 64 characters
        const pem64 = node_forge.pki.certificateToPem(cert, 64);
        const lines = pem64.spl    })
})