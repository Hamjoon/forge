let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.kem.rsa.create', function(done) {
    // generate a small RSA key pair (synchronous callback style)
    const bits = 512; // small size for fast test
    node_forge.pki.rsa.generateKeyPair({bits: bits, e: 0x10001, workers: 0}, function(err, keypair) {
      if (err) return done(err);

      // create a KDF (KDF1 with SHA‑256) and the RSA‑KEM instance
      const kdf = new node_forge.kem.kdf1(node_forge.md.sha256.create());
      const kem = node_forge.kem.rsa.create(kdf);

      // encrypt / encapsulate a 16‑byte secret
      const keyLength = 16;
      const result = kem.encrypt(keypair.publicKey, keyLength);

      // basic sanity checks
      assert.ok(result.encapsulation, 'encapsulation should be defined');
      assert.strictEqual(typeof result.encapsulation, 'string', 'encapsulation must be a string');
      assert.ok(result.key, 'key should be defined');
      assert.strictEqual(result.key.length, keyLength, 'key length should match requested length');

      // decrypt / decapsulate and verify the derived key matches
      const decryptedKey = kem.decrypt(keypair.privateKey, result.encapsulation, keyLength);
      assert.strictEqual(decryptedKey, result.key, 'decrypted key must equal the original key');

      done();
    });
  });
});