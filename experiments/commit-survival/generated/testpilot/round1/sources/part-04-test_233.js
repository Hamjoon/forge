let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificationRequestToPem', function(done) {
        // Generate a small RSA key pair (512 bits is enough for a quick test)
        const keys = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // Create a certification request (CSR)
        const csr = node_forge.pki.createCertificationRequest();
        csr.publicKey = keys.publicKey;
        csr.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }]);

        // Sign the CSR
        csr.sign(keys.privateKey);

        // Verify that the CSR is well‑formed
        assert.ok(node_forge.pki.verifyCertificationRequest(csr), 'CSR verification failed');

        // Convert CSR to PEM without specifying maxline
        const pem = node_forge.pki.certificationRequestToPem(csr);
        // Basic PEM format checks
        assert.ok(pem.startsWith('-----BEGIN CERTIFICATE REQUEST-----'), 'Missing PEM header');
        assert.ok(pem.includes('-----END CERTIFICATE REQUEST-----'), 'Missing PEM footer');

        // Convert CSR to PEM with a maxline of 64 characters
        const pem64 = node_forge.pki.certificationRequestToPem(csr, 64);
        const lines = pem64.spl    })
})