let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pkcs7.createEnvelopedData', function(done) {
        // Generate a small RSA key pair (fast for a unit test)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Create a self‑signed certificate to act as the recipient
        const cert = node_forge.pki.createCertificate();
        cert.publicKey = keypair.publicKey;
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
        const attrs = [{name: 'commonName', value: 'Test'}];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keypair.privateKey, node_forge.md.sha256.create());

        // The plaintext we will encrypt
        const plaintext = 'Hello, node-forge PKCS#7 EnvelopedData!';

        // Create the EnvelopedData object and add the recipient certificate
        const p7 = node_forge.pkcs7.createEnvelopedData();
        p7.addRecipient(cert);
        p7.content = node_forge.util.createBuffer(plaintext, 'utf8');

        // Perform the encryption
        p7.encrypt();

        // Serialize to DER (binary) format
        const der = node_forge.asn1.toDer(p7.toAsn1()).getBytes();

        // Parse the DER back into a PKCS#7 message
        const p7msg = node_forge.pkcs7.messageFromAsn1(node_forge.asn1.fromDer(der));

        // Decrypt using the private key of the recipient
        // The first (and only) recipient is at index 0
        p7msg.decrypt(p7msg.recipients[0], keypair.privateKey);

        // Retrieve the decrypted content as a UTF‑8 string
        const decrypted = p7msg.content.toString('utf8');

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext);

        done();
    });
});