let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.encrypt', function(done) {
    // generate a small RSA key pair for the test
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      const message = 'Hello, RSA!';
      // Convert the message to a binary string (UTF‑8 encoded)
      const messageBytes = node_forge.util.encodeUtf8(message);

      // Encrypt with the public key using the low‑level RSA encrypt function
      const encrypted = node_forge.pki.rsa.encrypt(messageBytes, keypair.publicKey);

      // Decrypt with the private key using the corresponding RSA decrypt function
      const decryptedBytes = node_forge.pki.rsa.decrypt(encrypted, keypair.privateKey);
      const decrypted = node_forge.util.decodeUtf8(decryptedBytes);

      // Verify that the decrypted text matches the original message
      assert.strictEqual(decrypted, message);
      done();
    });
  });
});