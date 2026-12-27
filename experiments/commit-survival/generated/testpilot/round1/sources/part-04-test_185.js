let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a more conventional variable name

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.decrypt', function(done) {
    // Generate a small RSA keypair for the test (512 bits is fast enough)
    const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Plaintext to encrypt/decrypt
    const plaintext = 'Hello, world!';

    // Encrypt with the public key (default RSAES-PKCS1 v1.5)
    const encrypted = keypair.publicKey.encrypt(plaintext, 'RSAES-PKCS1-V1_5');

    // Decrypt using the private key's built‑in decrypt method
    // (this is the simplest and most reliable way)
    const decrypted = keypair.privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext);

    done();
  });
});