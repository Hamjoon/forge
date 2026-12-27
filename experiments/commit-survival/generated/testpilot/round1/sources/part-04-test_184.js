let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.decrypt', function(done) {
    // Generate a small RSA keypair for the test (512 bits is fast enough)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Plaintext to encrypt/decrypt
    const plaintext = 'Hello, world!';

    // Encrypt with the public key (default RSAES-PKCS1 v1.5)
    const encrypted = keypair.publicKey.encrypt(plaintext);

    // Decrypt using the low‑level RSA decrypt function
    const decrypted = node_forge.pki.rsa.decrypt(encrypted, keypair.privateKey, keypair.publicKey);

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext);

    done();
  });
});