let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.certificateToAsn1', function(done) {
        // Generate a small RSA key pair (self‑contained, no external files)
        const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Create a simple self‑signed certificate
        const cert = node_forge.pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';
        const now = new Date();
        cert.validity.notBefore = new Date(now.getTime() - 1000); // a little before now
        cert.validity.notAfter  = new Date(now.getTime() + 365*24*60*60*1000); // +1 year
        const attrs = [{ name: 'commonName', value: 'example.org' }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.setExtensions([{
            name: 'basicConstraints',
            cA: false
        }]);
        cert.sign(keys.privateKey);

        // Convert the certificate to ASN.1
        const asn1 = node_forge.pki.certificateToAsn1(cert);

        // Verify that the ASN.1 structure is a SEQUENCE (the outermost X.509 cert)
        assert.strictEqual(asn1.tagClass, node_forge.asn1.Class.UNIVERSAL);
        assert.strictEqual(asn1.type, node_forge.asn1.Type.SEQUENCE);

        // Round‑trip: decode the ASN.1 back to a certificate and compare a field
        const decodedCert = node_forge.pki.certificateFromAsn1(asn1);
        assert.strictEqual(decodedCert.serialNumber, cert.serialNumber);

        done();
    });
});