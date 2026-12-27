let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pkcs1.decode_rsa_oaep', function(done) {
    // Generate a small RSA key pair for the test (512 bits is fast enough)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      const message = 'Hello OAEP';
      // Encrypt the message using RSA-OAEP with SHA-256
      const encrypted = node_forge.pki.rsa.encrypt(
        keypair.publicKey,
        message,
        'RSA-OAEP',
        {
          md: node_forge.md.sha256.create(),
          mgf1: {
            md: node_forge.md.sha256.create()
          }
        }
      );

      // Decrypt using the low‑level decode_rsa_oaep function
      const decrypted = node_forge.pkcs1.decode_rsa_oaep(
        keypair.privateKey,
        encrypted,
        {
          md: node_forge.md.sha256.create(),
          mgf1: {
            md: node_forge.md.sha256.create()
          }
        }
      );

      // Verify that the decrypted text matches the original message
      assert.strictEqual(decrypted, message);
      done();
    });
  });
});