// test-node_forge.js
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('RSA encrypt/decrypt works', function () {
    // Generate a small RSA key pair for testing (512 bits is sufficient for a quick test)
    const keypair = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Plain text to encrypt
    const message = 'Hello, world!';

    // Encrypt using the public key (use PKCS#1 v1.5 padding – the default for forge)
    const encrypted = keypair.publicKey.encrypt(message, 'RSAES-PKCS1-V1_5');

    // Decrypt using the private key
    const decrypted = keypair.privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');

    // Verify that the decrypted text matches the original message
    assert.strictEqual(decrypted, message);
  });
});