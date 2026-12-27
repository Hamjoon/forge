let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  // Give the test enough time for the key‑pair generation (which can be a bit slow)
  this.timeout(10000);   // 10 seconds

  it('test node-forge.pki.ed25519.publicKeyFromAsn1', function (done) {
    // Generate an Ed25519 key pair (asynchronous API)
    node_forge.pki.ed25519.generateKeyPair(function (err, keypair) {
      if (err) {
        return done(err);
      }

      // `publicKey` is a Uint8Array (or Buffer) containing the raw key bytes
      const publicKey = keypair.publicKey;

      // Encode the public key to an ASN.1 structure
      const asn1 = node_forge.pki.ed25519.publicKeyToAsn1(publicKey);

      // Decode the ASN.1 back to a public key
      const recoveredPublicKey = node_forge.pki.ed25519.publicKeyFromAsn1(asn1);

      // The recovered key should be identical to the original
      assert.deepStrictEqual(recoveredPublicKey, publicKey);
      done();
    });
  });
});