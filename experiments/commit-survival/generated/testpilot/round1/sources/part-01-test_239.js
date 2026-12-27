let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificationRequestFromAsn1', function(done) {
        // Generate a small RSA key pair (synchronous alternative not available, use async callback)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keys) {
            assert.ifError(err);

            // Create a certification request (CSR)
            let csr = node_forge.pki.createCertificationRequest();
            csr.publicKey = keys.publicKey;
            csr.setSubject([{
                name: 'commonName',
                value: 'example.org'
            }]);
            // Sign the CSR
            csr.sign(keys.privateKey);

            // Convert CSR to ASN.1
            let asn1 = node_forge.pki.certificationRequestToAsn1(csr);

            // Parse the ASN.1 back into a CSR object
            let parsedCsr = node_forge.pki.certificationRequestFromAsn1(asn1);

            // Verify that the parsed CSR has the expected subject CN
            let cnField = parsedCsr.subject.getField('CN');
            assert.ok(cnField, 'CN field should exist');
            assert.strictEqual(cnField.value, 'example.org');

            // Verify that the public key matches the original (compare modulus)
            let originalModulus = keys.publicKey.n.toString(16);
            let parsedModulus = parsedCsr.publicKey.n.toString(16);
            assert.strictEqual(parsedModulus, originalModulus, 'Public key modulus should match');

            // Verify the signature on the parsed CSR
            // In node-forge the CSR object has a `verify()` method.
            let verified = parsedCsr.verify();
            assert.ok(verified, 'Parsed CSR signature should be valid');

            done();
        });
    });
});