let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pkcs7.createEnvelopedData', function(done) {
    // Generate a small RSA key pair (synchronous generation is not provided,
    // so we use the async API and continue in the callback).
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      // Create a self‑signed certificate for the generated key pair.
      const cert = node_forge.pki.createCertificate();
      cert.publicKey = keypair.publicKey;
      cert.serialNumber = '01';
      const now = new Date();
      cert.validity.notBefore = now;
      cert.validity.notAfter = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
      const attrs = [{ name: 'commonName', value: 'Test' }];
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.sign(keypair.privateKey);

      // Create an EnvelopedData object, set its content, add the recipient,
      // encrypt, then decrypt and verify the result.
      const p7 = node_forge.pkcs7.createEnvelopedData();
      const originalMessage = 'Hello, Forge!';
      // The library expects a forge.util.ByteStringBuffer for the content.
      p7.content = node_forge.util.createBuffer(originalMessage, 'utf8');

      // Add the certificate as a recipient and encrypt the content.
      p7.addRecipient(cert);
      p7.encrypt();

      // Decrypt using the recipient info and the private key.
      p7.decrypt(p7.recipients[0], keypair.privateKey);

      // After decryption, p7.content should hold the original plaintext.
      const decryptedMessage = p7.content.getBytes();
      assert.strictEqual(decryptedMessage, originalMessage);

      done();
    });
  });
});