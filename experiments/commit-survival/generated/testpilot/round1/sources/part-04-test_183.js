// test-node_forge.js
const mocha = require('mocha');
const {describe, it} = mocha;
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test forge.pki.rsa encrypt/decrypt', function (done) {
    // Generate a small RSA key pair for the test (fast)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const message = 'Test message 123!';

    // Encrypt the message with the public key
    // Use the built‑in encrypt method on the public key.
    const encrypted = keypair.publicKey.encrypt(message, 'RSAES-PKCS1-V1_5');

    // Decrypt the ciphertext with the private key using the built‑in decrypt method
    const decrypted = keypair.privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');

    // Verify that the decrypted text matches the original message
    assert.strictEqual(decrypted, message);
    done();
  });
});