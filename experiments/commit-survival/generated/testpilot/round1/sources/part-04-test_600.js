let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pkcs7.messageFromPem', function(done) {
        const forge = node_forge;

        // Generate a small RSA key pair (synchronous, for test speed)
        const keys = forge.pki.rsa.generateKeyPair(512);

        // Create a self‑signed certificate
        const cert = forge.pki.createCertificate();
        cert.serialNumber = '01';
        const now = new Date();
        cert.validity.notBefore = now;
        cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 year
        cert.publicKey = keys.publicKey;
        cert.setSubject([{
            name: 'commonName',
            value: 'example.org'
        }]);
        cert.setIssuer(cert.subject.attributes);
        cert.sign(keys.privateKey);

        // Build a PKCS#7 signed data message
        const p7 = forge.pkcs7.createSignedData();
        const originalMessage = 'Hello, PKCS#7!';
        // Set the encapsulated content (must be a ByteBuffer)
        p7.content = forge.util.createBuffer(originalMessage, 'utf8');
        p7.addCertificate(cert);
        p7.addSigner({
            key: keys.privateKey,
            certificate: cert
        });
        // Ensure the content is encapsulated (detached = false)
        p7.sign({detached: false});

        // Convert the message to PEM and parse it back
        const pem = forge.pkcs7.messageToPem(p7);
        const parsed = forge.pkcs7.messageFromPem(pem);

        // Verify that the parsed content matches the original
        const parsedMessage = parsed.content.getBytes();
        assert.strictEqual(parsedMessage, originalMessage);

        // Verify that at least one certificate is present after parsing
        assert.ok(parsed.certificates && parsed.certificates.length > 0);

        done();
    });
});