let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificationRequestFromPem', function(done) {
        // ----- Happy path: valid CSR PEM -----
        const pki = node_forge.pki;
        // generate a small RSA key pair for speed
        const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const csr = pki.createCertificationRequest();
        csr.publicKey = keys.publicKey;
        csr.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }]);
        csr.sign(keys.privateKey);
        const validPem = pki.certificationRequestToPem(csr);

        // Parse the PEM back to a CSR object
        const parsedCsr = pki.certificationRequestFromPem(validPem);
        // Verify that the parsed CSR contains the expected subject CN
        const subject = parsedCsr.subject.attributes.find(attr => attr.name === 'commonName');
        assert(subject, 'Subject should contain a commonName attribute');
        assert.strictEqual(subject.value, 'example.org');

        // ----- Error case 1: wrong PEM header type -----
        const privateKeyPem = pki.privateKeyToPem(keys.privateKey);
        assert.throws(() => {
            pki.certificationRequestFromPem(privateKeyPem);
        }, err => {
            // The function should throw an Error with a custom headerType property
            return err instanceof Error &&
                   err.message.includes('PEM header type is not "CERTIFICATE REQUEST"') &&
                   err.headerType === 'PRIVATE KEY';
        }, 'Expected error for wrong PEM header type');

        // ----- Error case 2: encrypted PEM detection -----
        // Insert a Proc-Type header indicating encryption into a valid CSR PEM
        const pemLines = validPem.spl    })
})