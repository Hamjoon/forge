let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pkcs7.createEnvelopedData', function(done) {
        // Generate a small RSA key pair (fast for tests)
        const keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Create a self‑signed certificate for the generated key pair
        const cert = node_forge.pki.createCertificate();
        cert.publicKey = keys.publicKey;
        cert.serialNumber = '01';
        const now = new Date();
        cert.validity.notBefore = new Date(now.getTime() - 60000); // 1 minute ago
        cert.validity.notAfter  = new Date(now.getTime() + 365*24*60*60*1000); // +1 year
        const attrs = [{ name: 'commonName', value: 'example.org' }];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keys.privateKey);

        // Create an EnvelopedData object, add the recipient, set content and encrypt
        const p7 = node_forge.pkcs7.createEnvelopedData();
        p7.addRecipient(cert);
        const originalMessage = 'Hello World';
        p7.content = node_forge.util.createBuffer(originalMessage);
        p7.encrypt();

        // Serialize to PEM and parse back to simulate a real transmission
        const pem = node_forge.pkcs7.messageToPem(p7);
        const received = node_forge.pkcs7.messageFromPem(pem);

        // Decrypt using the private key of the recipient
        received.decrypt(received.recipients[0], keys.privateKey);
        const decryptedMessage = received.content.toString();

        // Verify that the decrypted content matches the original
        assert.strictEqual(decryptedMessage, originalMessage);
        done();
    });
});