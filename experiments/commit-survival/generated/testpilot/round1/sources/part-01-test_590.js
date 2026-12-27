let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.kem.rsa.create', function(done) {
    // Generate a small RSA key pair (fast for unit tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Simple KDF: just return the first `keySize` bytes of the secret
    const keySize = 16; // 128‑bit key
    const kdf = {
      generate: function(secret, keyLength) {
        // secret is a binary string; truncate or pad to keyLength
        if (secret.length >= keyLength) {
          return secret.substr(0, keyLength);
        }
        // pad with zeros if needed (should not happen in this test)
        return secret + '\0'.repeat(keyLength - secret.length);
      }
    };

    // Create the RSA‑KEM object
    const kem = node_forge.kem.rsa.create(kdf, {keySize: keySize});

    // Perform encapsulation (encryption) using the public key
    const encapsulation = kem.encrypt(keypair.publicKey);
    // `encapsulation` should contain `secret` and `encapsulatedKey`
    assert(encapsulation.secret, 'encapsulation should contain a secret');
    assert(encapsulation.encapsulatedKey, 'encapsulation should contain an encapsulated key');

    // Perform decapsulation (decryption) using the private key
    const recovered = kem.decrypt(keypair.privateKey, encapsulation.encapsulatedKey);
    // `recovered` should be a binary string of length `keySize`
    assert.strictEqual(recovered.length, keySize, 'recovered secret length should match keySize');

    // Verify that the derived secret matches the original secret (KDF is identity‑like)
    const originalKey = kdf.generate(encapsulation.secret, keySize);
    assert.strictEqual(
      node_forge.util.bytesToHex(originalKey),
      node_forge.util.bytesToHex(recovered),
      'derived secret should match the recovered secret'
    );

    done();
  });
});