let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.setPublicKey', function(done) {
    // Generate a small RSA key pair (synchronous callback style)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) {
        return done(err);
      }

      const privateKey = keypair.privateKey;
      const originalPublicKey = keypair.publicKey;

      // Extract modulus (n) and exponent (e) from the original public key
      const n = originalPublicKey.n;
      const e = originalPublicKey.e;

      // Re‑create the public key using setPublicKey
      const publicKey = node_forge.pki.rsa.setPublicKey(n, e);

      // ---------- Encryption / Decryption ----------
      const plaintext = 'Hello, RSA!';
      const encrypted = publicKey.encrypt(plaintext);          // default PKCS#1 v1.5 padding
      const decrypted = privateKey.decrypt(encrypted);        // default PKCS#1 v1.5 padding
      assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original');

      // ---------- Signing / Verification ----------
      // Create a SHA‑256 message digest of the plaintext
      const md = node_forge.md.sha256.create();
      md.update(plaintext, 'utf8');
      const digest = md.digest().getBytes();                  // binary string

      // Sign the digest with the private key (PKCS#1 v1.5)
      const signature = privateKey.sign(md);                  // uses the same digest internally

      // Verify the signature with the public key created via setPublicKey
      const isValid = publicKey.verify(digest, signature);
      assert.strictEqual(isValid, true, 'Signature should be verified successfully');

      done();
    });
  });
});