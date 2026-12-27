let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.kem.rsa.create', function(done) {
    // Generate a small RSA key pair for testing.
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Simple mock KDF: returns the first `keyLength` bytes of `r`,
    // padding with zero bytes if necessary.
    const kdf = {
      generate: function(r, keyLength) {
        if (r.length < keyLength) {
          return r + node_forge.util.fillString('\0', keyLength - r.length);
        }
        return r.slice(0, keyLength);
      }
    };

    // Create the KEM instance.
    const kem = node_forge.kem.rsa.create(kdf);

    // Define the desired secret key length (in bytes).
    const keyLength = 16; // 128‑bit secret

    // Perform encapsulation (encryption) to obtain the ciphertext and secret.
    const result = kem.encrypt(keypair.publicKey, keyLength);

    // Basic sanity checks on the returned object.
    assert(result && typeof result.encapsulation === 'string');
    assert(result && typeof result.key === 'string');

    // The encapsulation should be exactly the size of the RSA modulus in bytes.
    const modulusByteLength = Math.ceil(keypair.publicKey.n.bitLength() / 8);
    assert.strictEqual(result.encapsulation.length, modulusByteLength);

    // Decrypt the encapsulation and verify that the derived secret matches.
    const decryptedKey = kem.decrypt(keypair.privateKey, result.encapsulation, keyLength);
    assert.strictEqual(decryptedKey, result.key);

    done();
  });
});