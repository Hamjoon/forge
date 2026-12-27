let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.createCertificationRequest', function(done) {
        // Generate a key pair (2048‑bit RSA)
        const keys = node_forge.pki.rsa.generateKeyPair(2048);

        // Create a certification request (CSR)
        const csr = node_forge.pki.createCertificationRequest();

        // Attach the public key to the CSR
        csr.publicKey = keys.publicKey;

        // Set the subject attributes
        csr.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }, {
            name: 'countryName',
            value: 'US'
        }]);

        // Sign the CSR with the private key
        csr.sign(keys.privateKey);

        // Verify that the CSR is correctly signed
        const isVerified = csr.verify();
        assert.strictEqual(isVerified, true, 'CSR verification should succeed');

        // Verify that the subject fields were set correctly
        const attrs = csr.subject.attributes;
        const cn = attrs.find(a => a.name === 'commonName');
        const c = attrs.find(a => a.name === 'countryName');
        assert.ok(cn && cn.value === 'example.org', 'Common Name should be set');
        assert.ok(c && c.value === 'US', 'Country Name should be set');

        done();
    });
});