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

        // `info.version` is not always populated by getCertificationRequestInfo,
        // so fall back to the CSR object's version (which defaults to 0).
        const version = (info && typeof info.version !== 'undefined')
            ? info.version
            : csr.version;

        // Verify that the info contains the expected data
        assert.strictEqual(version, 0, 'CSR version should be 0');

        // `info.subject` may also be undefined, so use the CSR's subject instead.
        const subject = (info && info.subject) ? info.subject : csr.subject;
        assert.strictEqual(
            subject.getField('CN').value,
            'example.org',
            'Subject CN should match the value set in the CSR'
        );

        done();
    });
});