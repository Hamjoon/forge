let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs7.messageFromPem', function(done) {
    // Generate a small RSA key pair (512 bits to keep the test fast)
    let keys = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Create a self‑signed certificate
    let cert = node_forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    let now = new Date();
    cert.validity.notBefore = now;
    cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // +1 year
    let attrs = [{ name: 'commonName', value: 'example.org' }];
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    cert.setExtensions([{ name: 'basicConstraints', cA: true }]);
    cert.sign(keys.privateKey, node_forge.md.sha256.create());

    // Build a signed PKCS#7 message
    let p7 = node_forge.pkcs7.createSignedData();
    let originalMessage = 'Hello World';
    // Set the content that we want to sign
    p7.content = node_forge.util.createBuffer(originalMessage, 'utf8');
    p7.addCertificate(cert);
    p7.addSigner({
      key: keys.privateKey,
      certificate: cert,
      digestAlgorithm: node_forge.pki.oids.sha256
    });
    // Ensure the content is embedded (non‑detached) so it survives the PEM round‑trip
    p7.sign({detached: false});

    // Convert the PKCS#7 message to PEM
    let pem = node_forge.pkcs7.messageToPem(p7);

    // Parse the PEM back into a PKCS#7 message
    let parsed = node_forge.pkcs7.messageFromPem(pem);

    // ---- Assertions ----
    assert(parsed, 'Parsed PKCS#7 message should exist');
    assert(Array.isArray(parsed.certificates), 'Certificates should be an array');
    assert.strictEqual(parsed.certificates.length, 1, 'There should be exactly one certificate');

    // The content is stored inside `contentInfo.content` after parsing
    let parsedContent = parsed.contentInfo.content.getBytes();
    assert.strictEqual(parsedContent, originalMessage,
      'Message content should be preserved after PEM round‑trip');

    done();
  });
});