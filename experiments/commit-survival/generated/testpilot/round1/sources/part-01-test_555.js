let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pkcs7.messageToPem', function(done) {
        // Create a simple self‑signed certificate and key pair
        const keys = node_forge.pki.rsa.generateKeyPair(512);
        const cert = node_forge.pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
        const attrs = [{ name: 'commonName', value: 'test' }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keys.privateKey);

        // Build a PKCS#7 signed data object
        const p7 = node_forge.pkcs7.createSignedData();
        p7.content = node_forge.util.createBuffer('Hello World');
        p7.addCertificate(cert);
        p7.addSigner({
            key: keys.privateKey,
            certificate: cert
        });
        p7.sign();

        // 1. Test default PEM encoding
        const pem = node_forge.pkcs7.messageToPem(p7);
        // Header / footer must be present
        assert.ok(pem.startsWith('-----BEGIN PKCS7-----'), 'PEM should start with correct header');
        assert.ok(pem.trim().endsWith('-----END PKCS7-----'), 'PEM should end with correct footer');

        // Body must be non‑empty after base64 decoding
        const bodyLines = pem.spl    })
})