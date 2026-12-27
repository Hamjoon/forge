let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificateFromAsn1', function(done) {
        // Generate a keypair
        const keys = node_forge.pki.rsa.generateKeyPair(512);

        // Create a certificate
        const cert = node_forge.pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';

        const now = new Date();
        // Use whole‑second precision to avoid millisecond rounding differences
        cert.validity.notBefore = new Date(Math.floor((now.getTime() - 60000) / 1000) * 1000);
        cert.validity.notAfter  = new Date(Math.floor((now.getTime() + 365*24*60*60*1000) / 1000) * 1000);

        const attrs = [{
            name: 'commonName',
            value: 'example.org'
        }, {
            name: 'countryName',
            value: 'US'
        }, {
            shortName: 'ST',
            value: 'California'
        }, {
            name: 'localityName',
            value: 'San Francisco'
        }, {
            name: 'organizationName',
            value: 'Test Org'
        }, {
            shortName: 'OU',
            value: 'Test Unit'
        }];

        cert.setSubject(attrs);
        cert.setIssuer(attrs);

        // Self‑sign certificate
        cert.sign(keys.privateKey, node_forge.md.sha256.create());

        // Convert certificate to ASN.1
        const asn1 = node_forge.pki.certificateToAsn1(cert);
        // Convert back using certificateFromAsn1
        const parsedCert = node_forge.pki.certificateFromAsn1(asn1, true);

        // Verify that important fields match
        assert.strictEqual(parsedCert.serialNumber, cert.serialNumber, 'Serial numbers should match');
        assert.strictEqual(parsedCert.subject.getField('CN').value, cert.subject.getField('CN').value, 'Common Name should match');
        assert.strictEqual(parsedCert.issuer.getField('CN').value, cert.issuer.getField('CN').value, 'Issuer CN should match');

        // Compare dates with second‑level precision (the ASN.1 encoding drops milliseconds)
        const notBeforeEqual = Math.floor(parsedCert.validity.notBefore.getTime() / 1000) ===
                               Math.floor(cert.validity.notBefore.getTime() / 1000);
        const notAfterEqual  = Math.floor(parsedCert.validity.notAfter.getTime()  / 1000) ===
                               Math.floor(cert.validity.notAfter.getTime()  / 1000);
        assert.ok(notBeforeEqual, 'notBefore should match (to the second)');
        assert.ok(notAfterEqual,  'notAfter should match (to the second)');

        // Ensure the public key matches
        const originalPem = node_forge.pki.publicKeyToPem(cert.publicKey);
        const parsedPem   = node_forge.pki.publicKeyToPem(parsedCert.publicKey);
        assert.strictEqual(parsedPem, originalPem, 'Public keys should be identical');

        done();
    });
});