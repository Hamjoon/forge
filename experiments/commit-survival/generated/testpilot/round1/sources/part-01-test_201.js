let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.publicKeyFromAsn1', function(done) {
    // Generate a small RSA key pair (synchronous generation is not available,
    // so we use the asynchronous API provided by node-forge).
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) {
        return done(err);
      }

      // Original public key
      const originalPublicKey = keypair.publicKey;

      // Convert the public key to ASN.1 SubjectPublicKeyInfo
      const spkiAsn1 = node_forge.pki.publicKeyToAsn1(originalPublicKey);

      // Convert the ASN.1 back to a Forge public key object
      const recoveredPublicKey = node_forge.pki.publicKeyFromAsn1(spkiAsn1);

      // Verify that the recovered key matches the original (modulus and exponent)
      assert.strictEqual(
        recoveredPublicKey.n.toString(16),
        originalPublicKey.n.toString(16),
        'Modulus should be identical'
      );
      assert.strictEqual(
        recoveredPublicKey.e.toString(16),
        originalPublicKey.e.toString(16),
        'Exponent should be identical'
      );

      done();
    });
  });
});