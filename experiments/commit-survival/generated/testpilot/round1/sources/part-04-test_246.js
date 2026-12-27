let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.getCertificationRequestInfo', function(done) {
        // Generate a small RSA key pair (synchronous, for test speed)
        const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Create a CSR and set a simple subject
        const csr = node_forge.pki.createCertificationRequest();
        csr.publicKey = keys.publicKey;
        csr.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }]);

        // Sign the CSR
        csr.sign(keys.privateKey);

        // Retrieve the CertificationRequestInfo object
        const info = node_forge.pki.getCertificationRequestInfo(csr);

        // Verify that the info contains the expected data
        assert.strictEqual(info.version, 0, 'CSR version should be 0');
        assert.strictEqual(
            info.subject.getField('CN').value,
            'example.org',
            'Subject CN should match the value set in the CSR'
        );

        done();
    });
});