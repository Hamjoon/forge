let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.kem.kdf1', function(done) {
    // generate a small RSA key pair for the test (fast)
    node_forge.rsa.generateKeyPair({bits: 512, e: 0x10001, workers: -1}, function(err, keypair) {
      if (err) {
        return done(err);
      }

      // create KDF1 using SHA-1 (default digest length)
      const kdf1 = new node_forge.kem.kdf1(node_forge.md.sha1.create());
      const kem = node_forge.kem.rsa.create(kdf1);

      // encrypt a 16‑byte secret using the public key
      const keyLength = 16; // bytes
      const encResult = kem.encrypt(keypair.publicKey, keyLength);
      assert(encResult && typeof encResult === 'object', 'encrypt should return an object');
      assert(encResult.key, 'encrypt result must contain a key');
      assert(encResult.encapsulation, 'encrypt result must contain an encapsulation');
      assert.strictEqual(encResult.key.length, keyLength, 'derived key length should match requested length');

      // decrypt using the private key and compare the derived key
      const decKey = kem.decrypt(keypair.privateKey, encResult.encapsulation, keyLength);
      assert(decKey, 'decrypt should return a key');
      assert.strictEqual(decKey.length, keyLength, 'decrypted key length should match requested length');
      assert.strictEqual(decKey, encResult.key, 'decrypted key must equal the original derived key');

      done();
    });
  });
});