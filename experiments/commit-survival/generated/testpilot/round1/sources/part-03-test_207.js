let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.pki.certificationRequestFromPem', function(done) {
        // Generate a small RSA key pair (512 bits is enough for a quick test)
        const keys = node_forge.pki.rsa.generateKeyPair(512);

        // Create a certification request (CSR) and populate it
        const csr = node_forge.pki.createCertificationRequest();
        csr.publicKey = keys.publicKey;
        csr.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }, {
            name: 'countryName',
            value: 'US'
        }]);

        // Sign the CSR with the private key
        csr.sign(keys.privateKey);

        // Convert the CSR to PEM format
        const pem = node_forge.pki.certificationRequestToPem(csr);

        // Parse the PEM back into a CSR object
        const parsedCsr = node_forge.pki.certificationRequestFromPem(pem);

        // Verify the signature of the parsed CSR
        const isVerified = parsedCsr.verify();
        assert.strictEqual(isVerified, true, 'Parsed CSR should verify its signature');

        // Ensure the subject fields are preserved
        const attrs = parsedCsr.subject.attributes;
        const cnAttr = attrs.find(a => a.name === 'commonName');
        const cAttr = attrs.find(a => a.name === 'countryName');

        assert.ok(cnAttr && cnAttr.value === 'example.org', 'commonName should be "example.org"');
        assert.ok(cAttr && cAttr.value === 'US', 'countryName should be "US"');

        done();
    });
});