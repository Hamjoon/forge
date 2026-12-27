let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.kem.rsa.create', function(done) {
    // generate a small RSA key pair (synchronous generation is not guaranteed,
    // so we use the async API and finish the test in the callback)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      // create a KDF (KDF1 with SHA‑1) and the RSA‑KEM instance
      var kdf = new node_forge.kem.kdf1(node_forge.md.sha1.create());
      var kem = node_forge.kem.rsa.create(kdf);

      // encapsulate a 16‑byte secret using the public key
      var result = kem.encrypt(keypair.publicKey, 16);

      // basic sanity checks
      assert.ok(result.encapsulation, 'encapsulation should be present');
      assert.strictEqual(result.key.length, 16, 'generated key should be 16 bytes');

      // recover the secret using the private key
      var recovered = kem.decrypt(keypair.privateKey, result.encapsulation, 16);

      // the recovered key must match the original key
      assert.strictEqual(recovered, result.key, 'recovered key must equal original key');

      done();
    });
  });
});