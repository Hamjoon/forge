let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pkcs7.createSignedData', function(done) {
        // Generate a temporary RSA key pair
        const pki = node_forge.pki;
        const keys = pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});

        // Create a self‑signed certificate for the generated key pair
        const cert = pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
        const attrs = [{ name: 'commonName', value: 'example.org' }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keys.privateKey, node_forge.md.sha256.create());

        // Build a PKCS#7 SignedData object
        const p7 = node_forge.pkcs7.createSignedData();
        // Set some arbitrary content to be signed
        p7.content = node_forge.util.createBuffer('Hello, world!');
        // Attach the certificate so verification can locate it
        p7.addCertificate(cert);
        // Add a signer using the generated private key and certificate
        p7.addSigner({
            key: keys.privateKey,
            certificate: cert,
            digestAlgorithm: node_forge.pki.oids.sha256,
        });
        // Perform the signing operation
        p7.sign();

        // Verify the signature – this should succeed with the attached cert
        const verified = p7.verify();
        assert.strictEqual(verified, true, 'PKCS#7 signature verification failed');

        done();
    });
});