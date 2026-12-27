let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.kem.kdf1', function(done) {
    try {
      // Generate a small RSA key pair synchronously (fast for a unit test)
      const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

      // Create a KDF1 instance using SHA‑256 (default digest length will be 32 bytes)
      const kdf1 = new node_forge.kem.kdf1(node_forge.md.sha256.create());

      // Create the RSA KEM object with the KDF
      const kem = node_forge.kem.rsa.create(kdf1);

      // Length of the secret key to derive (in bytes)
      const keyLength = 16;

      // Perform encapsulation (encryption) – returns {encapsulation, key}
      const encapsulationResult = kem.encrypt(keypair.publicKey, keyLength);

      // Perform decapsulation (decryption) – should recover the same key
      const recoveredKey = kem.decrypt(
        keypair.privateKey,
        encapsulationResult.encapsulation,
        keyLength
      );

      // Verify that the recovered key matches the original derived key
      assert.strictEqual(
        recoveredKey,
        encapsulationResult.key,
        'The key recovered by KEM decrypt must equal the key produced by encrypt'
      );

      done();
    } catch (err) {
      done(err);
    }
  });
});