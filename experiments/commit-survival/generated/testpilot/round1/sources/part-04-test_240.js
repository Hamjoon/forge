let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificationRequestToPem', function(done) {
        // generate a key pair
        const keys = node_forge.pki.rsa.generateKeyPair(1024);
        // create a certification request (CSR)
        const csr = node_forge.pki.createCertificationRequest();
        csr.publicKey = keys.publicKey;
        csr.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }, {
            name: 'countryName',
            value: 'US'
        }, {
            shortName: 'ST',
            value: 'Virginia'
        }, {
            name: 'localityName',
            value: 'Blacksburg'
        }, {
            name: 'organizationName',
            value: 'Test Org'
        }]);
        // sign the CSR
        csr.sign(keys.privateKey);

        // Convert CSR to PEM without maxline (default)
        const pemDefault = node_forge.pki.certificationRequestToPem(csr);
        // Convert CSR to PEM with a custom maxline (e.g., 64 characters)
        const maxLine = 64;
        const pemCustom = node_forge.pki.certificationRequestToPem(csr, maxLine);

        // Basic PEM format checks
        assert.ok(pemDefault.startsWith('-----BEGIN CERTIFICATE REQUEST-----'), 'Default PEM should start with proper header');
        assert.ok(pemDefault.trim().endsWith('-----END CERTIFICATE REQUEST-----'), 'Default PEM should end with proper footer');

        assert.ok(pemCustom.startsWith('-----BEGIN CERTIFICATE REQUEST-----'), 'Custom PEM should start with proper header');
        assert.ok(pemCustom.trim().endsWith('-----END CERTIFICATE REQUEST-----'), 'Custom PEM should end with proper footer');

        // Verify that the custom maxline actually limits line length
        const lines = pemCustom.spl    })
})