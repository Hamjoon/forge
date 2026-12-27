let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pkcs1.encode_rsa_oaep', function(done) {
    // Generate a small RSA key pair for the test (512 bits is sufficient for a quick unit test)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      const publicKey = keypair.publicKey;
      const privateKey = keypair.privateKey;
      const message = 'Hello OAEP!';

      // Encode the message using RSA-OAEP with the public key
      const encoded = node_forge.pkcs1.encode_rsa_oaep(publicKey, message);
      // Decode the ciphertext using RSA-OAEP with the private key
      const decoded = node_forge.pkcs1.decode_rsa_oaep(privateKey, encoded);

      // Verify that the round‑trip returns the original message
      assert.strictEqual(decoded, message);
      done();
    });
  });
});