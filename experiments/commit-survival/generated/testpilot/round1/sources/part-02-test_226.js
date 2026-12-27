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
        cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 min ago
        cert.validity.notAfter = new Date(now.getTime() + 365*24*60*60*1000); // +1 year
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
        // Self-sign certificate
        cert.sign(keys.privateKey, node_forge.md.sha256.create());

        // Convert certificate to ASN.1
        const asn1 = node_forge.pki.certificateToAsn1(cert);
        // Convert back using certificateFromAsn1
        const parsedCert = node_forge.pki.certificateFromAsn1(asn1, true);

        // Verify that important fields match
        assert.strictEqual(parsedCert.serialNumber, cert.serialNumber, 'Serial numbers should match');
        assert.strictEqual(parsedCert.subject.getField('CN').value, cert.subject.getField('CN').value, 'Common Name should match');
        assert.strictEqual(parsedCert.issuer.getField('CN').value, cert.issuer.getField('CN').value, 'Issuer CN should match');
        assert.strictEqual(parsedCert.validity.notBefore.getTime(), cert.validity.notBefore.getTime(), 'notBefore should match');
        assert.strictEqual(parsedCert.validity.notAfter.getTime(), cert.validity.notAfter.getTime(), 'notAfter should match');

        // Ensure the public key matches
        const originalPem = node_forge.pki.publicKeyToPem(cert.publicKey);
        const parsedPem = node_forge.pki.publicKeyToPem(parsedCert.publicKey);
        assert.strictEqual(parsedPem, originalPem, 'Public keys should be identical');

        done();
    });
});