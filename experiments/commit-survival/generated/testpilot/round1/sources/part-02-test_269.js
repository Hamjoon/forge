let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  // give the suite a larger timeout in case key generation is slow
  this.timeout(10000);

  it('test node-forge.pki.ed25519.publicKeyFromAsn1', function (done) {
    // Increase the timeout for this individual test as well (optional)
    this.timeout(10000);

    // Generate an Ed25519 key pair
    node_forge.pki.ed25519.generateKeyPair(function (err, keypair) {
      if (err) {
        return done(err);
      }

      // Original public key (Uint8Array)
      const originalPublicKey = keypair.publicKey;

      // Convert the public key to ASN.1
      const asn1 = node_forge.pki.ed25519.publicKeyToAsn1(originalPublicKey);

      // Convert back from ASN.1 to a public key
      const recoveredPublicKey = node_forge.pki.ed25519.publicKeyFromAsn1(asn1);

      // Verify that the recovered key matches the original
      assert.deepStrictEqual(
        Buffer.from(recoveredPublicKey),
        Buffer.from(originalPublicKey)
      );

      done();
    });
  });
});