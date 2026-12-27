let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificationRequestFromPem', function(done) {
        // 1. Generate a small RSA key pair and a CSR
        const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const csr = node_forge.pki.createCertificationRequest();
        csr.publicKey = keys.publicKey;
        csr.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }]);
        csr.sign(keys.privateKey);
        // Convert CSR to PEM
        const pem = node_forge.pki.certificationRequestToPem(csr);

        // 2. Normal operation – should return a CSR object with the same subject
        const parsedCsr = node_forge.pki.certificationRequestFromPem(pem);
        assert(parsedCsr, 'Parsed CSR should be truthy');
        const subjectAttrs = parsedCsr.subject.attributes;
        const cnAttr = subjectAttrs.find(a => a.name === 'commonName');
        assert(cnAttr && cnAttr.value === 'example.org', 'Subject CN should match');

        // 3. Wrong PEM type – use a private key PEM and expect a specific error
        const privateKeyPem = node_forge.pki.privateKeyToPem(keys.privateKey);
        assert.throws(() => {
            node_forge.pki.certificationRequestFromPem(privateKeyPem);
        }, err => {
            // The function should throw an Error with a `headerType` property
            return err instanceof Error &&
                   err.message.includes('PEM header type is not "CERTIFICATE REQUEST"') &&
                   err.headerType === 'PRIVATE KEY';
        }, 'Should throw error for non‑CERTIFICATE REQUEST PEM');

        // 4. Encrypted PEM detection – inject a Proc-Type header indicating encryption
        const pemLines = pem.spl    })
})