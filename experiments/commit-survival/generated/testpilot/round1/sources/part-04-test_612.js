let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pkcs12.pkcs12FromAsn1', function(done) {
        // Setup: create a simple PKCS#12 structure in memory
        const pki = node_forge.pki;
        const pkcs12 = node_forge.pkcs12;
        const password = 'testpassword';

        // Generate a small RSA key pair (synchronous for test speed)
        const keys = pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Create a self‑signed certificate
        const cert = pki.createCertificate();
        cert.serialNumber = '01';
        const now = new Date();
        cert.validity.notBefore = new Date(now.getTime() - 60000);
        cert.validity.notAfter = new Date(now.getTime() + 365*24*60*60*1000);
        const attrs = [{name: 'commonName', value: 'example.org'}];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.publicKey = keys.publicKey;
        cert.sign(keys.privateKey, node_forge.md.sha256.create());

        // Create a PKCS#12 container with the key and certificate.
        // node‑forge does not expose a `pkcs12.create` function; instead we use
        // `toPkcs12Asn1` to build the ASN.1 structure directly.
        const p12Asn1 = pkcs12.toPkcs12Asn1(
            keys.privateKey,
            [cert],
            password,
            {
                algorithm: '3des',          // simple algorithm for speed
                friendlyName: 'test'        // optional friendly name
            }
        );

        // Parse the ASN.1 back into a PKCS#12 object
        const parsed = pkcs12.pkcs12FromAsn1(p12Asn1, false, password);

        // Verify that the parsed PKCS#12 contains the expected key and cert bags
        const keyBags = parsed.getBags({bagType: pkcs12.oids.pkcs8ShroudedKeyBag});
        const certBags = parsed.getBags({bagType: pkcs12.oids.certBag});

        assert.ok(keyBags[pkcs12.oids.pkcs8ShroudedKeyBag], 'Key bag should exist');
        assert.strictEqual(
            keyBags[pkcs12.oids.pkcs8ShroudedKeyBag].length,
            1,
            'Exactly one key bag expected'
        );

        assert.ok(certBags[pkcs12.oids.certBag], 'Certificate bag should exist');
        assert.strictEqual(
            certBags[pkcs12.oids.certBag].length,
            1,
            'Exactly one certificate bag expected'
        );

        // Ensure the certificate inside the parsed PKCS#12 matches the original
        const parsedCert = certBags[pkcs12.oids.certBag][0].cert;
        assert.strictEqual(
            parsedCert.serialNumber,
            cert.serialNumber,
            'Certificate serial numbers should match'
        );

        done();
    });
});