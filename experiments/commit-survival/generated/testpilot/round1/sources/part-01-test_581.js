let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pkcs12.toPkcs12Asn1', function(done) {
        // Generate a small RSA key pair (1024 bits for speed in tests)
        const keys = node_forge.pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});

        // Create a self‑signed certificate
        const cert = node_forge.pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
        const attrs = [{name: 'commonName', value: 'example.org'}];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keys.privateKey, node_forge.md.sha256.create());

        // Password for the PKCS#12 container
        const password = 'testPassword';

        // Convert to PKCS#12 ASN.1 structure
        const pkcs12Asn1 = node_forge.pkcs12.toPkcs12Asn1(
            keys.privateKey,
            cert,
            password,
            {algorithm: '3des'} // use a deterministic algorithm for the test
        );

        // Basic sanity checks on the ASN.1 object
        assert.ok(pkcs12Asn1, 'PKCS#12 ASN.1 object should be created');

        // The ASN.1 object returned by toPkcs12Asn1 is a SEQUENCE.
        // Its tag class should be UNIVERSAL (0) and its tag number (type) should be 16.
        assert.strictEqual(
            pkcs12Asn1.tagClass,
            node_forge.asn1.Class.UNIVERSAL,
            'ASN.1 tag class should be UNIVERSAL'
        );
        assert.strictEqual(
            pkcs12Asn1.type,
            16, // SEQUENCE tag number
            'ASN.1 type should be SEQUENCE (16)'
        );

        // Encode to DER and ensure we get a non‑empty buffer
        const der = node_forge.asn1.toDer(pkcs12Asn1).getBytes();
        assert.ok(der && der.length > 0, 'DER encoding should produce non‑empty output');

        // Decode back to a PKCS#12 object and verify it contains the key and cert
        const pkcs12 = node_forge.pkcs12.pkcs12FromAsn1(pkcs12Asn1, password);
        assert.ok(pkcs12, 'PKCS#12 object should be parsed from ASN.1');

        // Extract bags and ensure the key and certificate are present
        const keyBags = pkcs12.getBags({bagType: node_forge.pki.oids.keyBag});
        const certBags = pkcs12.getBags({bagType: node_forge.pki.oids.certBag});

        assert.ok(Object.keys(keyBags).length > 0, 'Key bag should be present');
        assert.ok(Object.keys(certBags).length > 0, 'Certificate bag should be present');

        // Verify that the extracted key matches the original private key (by modulus)
        const extractedKey = keyBags[node_forge.pki.oids.keyBag][0].key;
        assert.strictEqual(
            extractedKey.n.toString(16),
            keys.privateKey.n.toString(16),
            'Extracted private key should match the original'
        );

        // Verify that the extracted certificate matches the original (by serial number)
        const extractedCert = certBags[node_forge.pki.oids.certBag][0].cert;
        assert.strictEqual(
            extractedCert.serialNumber,
            cert.serialNumber,
            'Extracted certificate should match the original'
        );

        done();
    });
});