let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pkcs12.toPkcs12Asn1', function(done) {
        // Generate a small RSA key pair (fast for tests)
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

        // ---------- Default (AES) PKCS#12 ----------
        const p12Asn1 = node_forge.pkcs12.toPkcs12Asn1(
            keys.privateKey,
            [cert],
            'testPassword'               // password
        );

        // Encode to DER and decode back to a PKCS#12 object
        const p12Der = node_forge.asn1.toDer(p12Asn1).getBytes();

        // NOTE: the correct function name is `pkcs12FromAsn1`
        const p12 = node_forge.pkcs12.pkcs12FromAsn1(
            node_forge.asn1.fromDer(p12Der),
            'testPassword',   // password
            false             // strict (set to false to allow empty MAC)
        );

        // Verify that the private key is present and matches the original
        const keyBags = p12.getBags({ bagType: node_forge.pki.oids.pkcs8ShroudedKeyBag });
        assert(keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag], 'Shrouded key bag missing');
        const retrievedKey = keyBags[node_forge.pki.oids.pkcs8ShroudedKeyBag][0].key;
        assert.strictEqual(
            retrievedKey.n.toString(16),
            keys.privateKey.n.toString(16),
            'Private key modulus should match original'
        );

        // Verify that the certificate is present and matches the original
        const certBags = p12.getBags({ bagType: node_forge.pki.oids.certBag });
        assert(certBags[node_forge.pki.oids.certBag], 'Certificate bag missing');
        const retrievedCert = certBags[node_forge.pki.oids.certBag][0].cert;
        assert.strictEqual(
            retrievedCert.serialNumber,
            cert.serialNumber,
            'Certificate serial number should match original'
        );

        // ---------- PKCS#12 with Triple DES ----------
        const p12Asn13des = node_forge.pkcs12.toPkcs12Asn1(
            keys.privateKey,
            [cert],
            'testPassword',
            { algorithm: '3des' }        // force Triple DES
        );

        const p12Der3 = node_forge.asn1.toDer(p12Asn13des).getBytes();
        const p12_3des = node_forge.pkcs12.pkcs12FromAsn1(
            node_forge.asn1.fromDer(p12Der3),
            'testPassword',
            false
        );

        const keyBags3 = p12_3des.getBags({ bagType: node_forge.pki.oids.pkcs8ShroudedKeyBag });
        assert(keyBags3[node_forge.pki.oids.pkcs8ShroudedKeyBag], 'Shrouded key bag missing in 3DES PKCS#12');

        done();
    });
});