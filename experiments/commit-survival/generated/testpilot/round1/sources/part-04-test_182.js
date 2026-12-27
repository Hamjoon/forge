let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.decrypt', function(done) {
    // generate a small RSA key pair (synchronous callback style)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      const plaintext = 'hello world';
      // encrypt with the public key (defaults to PKCS#1 v1.5 padding)
      const encrypted = keypair.publicKey.encrypt(plaintext);

      // decrypt using the low‑level RSA decrypt function
      const decrypted = node_forge.pki.rsa.decrypt(encrypted, keypair.privateKey, false);
      assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original');

      // verify that an invalid ciphertext length throws the expected error
      const truncated = encrypted.slice(0, encrypted.length - 1);
      assert.throws(() => {
        node_forge.pki.rsa.decrypt(truncated, keypair.privateKey, false);
      }, /Encrypted message length is invalid/);

      done();
    });
  });
});