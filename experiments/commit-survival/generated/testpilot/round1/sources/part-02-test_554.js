let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pkcs1.decrypt_rsa_oaep', function(done) {
    // Generate a small RSA key pair for the test (512 bits is fast enough)
    forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      const message = 'Hello OAEP';
      // Encrypt the message using RSA-OAEP with SHA-256
      const encrypted = forge.pki.rsa.encrypt(
        keypair.publicKey,
        message,
        'RSA-OAEP',
        {
          md: forge.md.sha256.create(),
          mgf1: {
            md: forge.md.sha256.create()
          }
        }
      );

      // Decrypt using the low‑level decrypt_rsa_oaep function
      const decrypted = forge.pkcs1.decrypt_rsa_oaep(
        keypair.privateKey,
        encrypted,
        {
          md: forge.md.sha256.create(),
          mgf1: {
            md: forge.md.sha256.create()
          }
        }
      );

      // Verify that the decrypted text matches the original message
      assert.strictEqual(decrypted, message);
      done();
    });
  });
});