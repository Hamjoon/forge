let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificateToAsn1', function(done) {
        // Generate a small RSA key pair (kept small for speed in tests)
        const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Create a self‑signed certificate
        const cert = node_forge.pki.createCertificate();
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

        const attrs = [{ name: 'commonName', value: 'example.org' }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.publicKey = keys.publicKey;
        cert.sign(keys.privateKey);

        // Convert the certificate to an ASN.1 object
        const asn1 = node_forge.pki.certificateToAsn1(cert);
        assert.ok(asn1, 'ASN.1 object should be created');

        // Convert back to a certificate
        const cert2 = node_forge.pki.certificateFromAsn1(asn1);
        assert.strictEqual(cert.serialNumber, cert2.serialNumber, 'Serial numbers should match');

        // Helper to strip implementation‑specific fields (e.g. valueTagClass)
        const normalizeAttrs = (attrs) => attrs.map(a => ({
            name: a.name,
            shortName: a.shortName,
            type: a.type,
            value: a.value
        }));

        // Compare subject and issuer attributes after normalisation
        assert.deepStrictEqual(
            normalizeAttrs(cert.subject.attributes),
            normalizeAttrs(cert2.subject.attributes),
            'Subject attributes should match'
        );
        assert.deepStrictEqual(
            normalizeAttrs(cert.issuer.attributes),
            normalizeAttrs(cert2.issuer.attributes),
            'Issuer attributes should match'
        );

        done();
    });
});