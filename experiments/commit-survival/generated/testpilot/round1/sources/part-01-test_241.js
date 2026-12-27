let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.distinguishedNameToAsn1', function(done) {
        // Create a simple certificate to obtain a distinguished name (DN) object
        let cert = node_forge.pki.createCertificate();
        // Add a couple of attributes to the subject DN
        cert.subject.addAttribute({ name: 'commonName', value: 'example.org' });
        cert.subject.addAttribute({ name: 'countryName', value: 'US' });

        // Convert the DN to an ASN.1 structure
        let asn1 = node_forge.pki.distinguishedNameToAsn1(cert.subject);

        // Basic sanity checks on the returned ASN.1 object
        assert.ok(asn1, 'ASN.1 object should be returned');
        // The top‑level type for a DN is a SEQUENCE
        assert.strictEqual(asn1.type, node_forge.asn1.Type.SEQUENCE, 'Top‑level ASN.1 type should be SEQUENCE');

        // Encode to DER and ensure we get a non‑empty byte string
        let derBytes = node_forge.asn1.toDer(asn1).getBytes();
        assert.ok(derBytes && derBytes.length > 0, 'DER encoding should produce non‑empty output');

        done();
    });
});