let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pkcs7.createEnvelopedData', function(done) {
        // Generate a temporary RSA key pair and self‑signed certificate
        const pki = node_forge.pki;
        const keys = pki.rsa.generateKeyPair({bits: 1024, e: 0x10001});
        const cert = pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
        const attrs = [{name: 'commonName', value: 'test'}];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keys.privateKey);

        // Create EnvelopedData (not EncryptedData), add a recipient, encrypt some plaintext
        const p7 = node_forge.pkcs7.createEnvelopedData();
        const plaintext = 'Hello, world!';
        p7.content = node_forge.util.createBuffer(plaintext, 'utf8');
        p7.addRecipient(cert);               // <-- now a valid function
        p7.encrypt();                         // defaults to AES‑256-CBC

        // Serialize to DER and parse back into a PKCS#7 message
        const der = node_forge.asn1.toDer(p7.toAsn1()).getBytes();
        const p7msg = node_forge.pkcs7.messageFromAsn1(node_forge.asn1.fromDer(der));

        // Decrypt using the private key of the recipient
        p7msg.decrypt(p7msg.recipients[0], keys.privateKey);
        const decrypted = p7msg.content.toString('utf8');

        // Verify that the decrypted data matches the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});