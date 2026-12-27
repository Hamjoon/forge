let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.encryptRsaPrivateKey', function(done) {
    // generate a small RSA key pair (synchronous generation is not guaranteed,
    // so we use the async API and continue in the callback)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      const password = 'testpassword';

      // ----- PKCS#8 encryption (default) -----
      const pemPkcs8 = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
      const decryptedPkcs8 = node_forge.pki.decryptRsaPrivateKey(pemPkcs8, password);
      // compare the essential RSA parameters
      assert.strictEqual(decryptedPkcs8.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(decryptedPkcs8.e.toString(16), keypair.privateKey.e.toString(16));
      assert.strictEqual(decryptedPkcs8.d.toString(16), keypair.privateKey.d.toString(16));

      // ----- Legacy encryption (AES-128-CBC) -----
      const pemLegacy = node_forge.pki.encryptRsaPrivateKey(
        keypair.privateKey,
        password,
        {legacy: true, algorithm: 'aes128'}
      );
      const decryptedLegacy = node_forge.pki.decryptRsaPrivateKey(pemLegacy, password);
      assert.strictEqual(decryptedLegacy.n.toString(16), keypair.privateKey.n.toString(16));
      assert.strictEqual(decryptedLegacy.e.toString(16), keypair.privateKey.e.toString(16));
      assert.strictEqual(decryptedLegacy.d.toString(16), keypair.privateKey.d.toString(16));

      // ----- Unsupported algorithm should throw -----
      assert.throws(() => {
        node_forge.pki.encryptRsaPrivateKey(
          keypair.privateKey,
          password,
          {legacy: true, algorithm: 'unsupported-algo'}
        );
      }, function(err) {
        // ensure the thrown error has the expected shape
        return err instanceof Error && err.algorithm === 'unsupported-algo';
      });

      done();
    });
  });
});